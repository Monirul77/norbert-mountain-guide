/*
 * The authorization gate, checked against the REAL route table rather than a
 * list written out by hand here.
 *
 * Every route under /api/v1/admin is read back out of Fastify's own radix
 * tree and injected without a cookie. Anything that is not one of the three
 * auth endpoints must answer 401. A list maintained in this file would drift
 * the moment Phase 3 adds an endpoint; this cannot.
 */
import { afterEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";

import { buildApp } from "../../../src/app.js";
import { parseEnv } from "../../../src/config/env.js";
import { adminSessions } from "../../../src/db/schema.js";
import { revokeAllSessions } from "../../../src/lib/adminSession.js";
import { adminCookieName } from "../../../src/modules/admin/admin.auth.js";
import {
  ADMIN_HEADERS,
  adminEnv,
  buildTestApp,
  loginAsAdmin,
  type TestApp,
} from "../../helpers/buildTestApp.js";
import { TEST_DATABASE_URL, openTestDatabase } from "../../helpers/testDatabase.js";

/** The only routes allowed to answer anything but 401 without a session. */
const PUBLIC_ADMIN_ROUTES = new Set([
  "POST /api/v1/admin/auth/login",
  "POST /api/v1/admin/auth/logout",
  "GET /api/v1/admin/auth/session",
  "HEAD /api/v1/admin/auth/session",
]);

/**
 * A stand-in for the endpoints Phase 3 will add: several methods, a param
 * route, and one that would be trivial to forget to protect if protection
 * were opt-in per route.
 */
function probeRoutes(scope: FastifyInstance): void {
  scope.get("/probe", async () => ({ ok: true as const }));
  scope.get("/probe/:id", async (request) => ({ ok: true as const, id: request.params }));
  scope.post("/probe", async () => ({ ok: true as const }));
  scope.patch("/probe/:id", async () => ({ ok: true as const }));
  scope.delete("/probe/:id", async () => ({ ok: true as const }));
  scope.get("/whoami", async (request) => ({
    ok: true as const,
    sessionId: request.adminSession?.id ?? null,
  }));
}

/**
 * Parses `printRoutes` into concrete (method, url) pairs.
 *
 * Nested lines carry only their own path segment, so the parser accumulates
 * parents by indentation depth — four columns per level. The assertion that
 * the three auth routes come back is what guards this parser: if Fastify ever
 * changes the format, these tests fail loudly instead of quietly checking
 * nothing.
 */
function collectRoutes(tree: string): { method: string; url: string }[] {
  const routes: { method: string; url: string }[] = [];
  const parents: string[] = [];

  for (const line of tree.split("\n")) {
    const match = /^((?:[│ ]\s{3})*)(?:├──|└──) (.*)$/.exec(line);
    if (!match) continue;

    const depth = (match[1] as string).length / 4;
    const rest = match[2] as string;
    const methods = / \(([A-Z, ]+)\)$/.exec(rest);
    const segment = methods ? rest.slice(0, rest.length - methods[0].length) : rest;

    parents.length = depth;
    parents[depth] = segment;

    if (methods) {
      const url = parents.slice(0, depth + 1).join("");
      for (const method of (methods[1] as string).split(", ")) routes.push({ method, url });
    }
  }

  return routes;
}

/** Replaces `:param` placeholders so the URL can actually be injected. */
function concreteUrl(url: string): string {
  return url.replace(/:[^/]+/g, "00000000-0000-4000-8000-000000000000");
}

let harness: TestApp | undefined;

afterEach(async () => {
  await harness?.close();
  harness = undefined;
});

async function adminApp(): Promise<TestApp> {
  harness = await buildTestApp(await adminEnv(), { adminProtectedRoutes: probeRoutes });
  return harness;
}

function adminRoutes(app: FastifyInstance) {
  return collectRoutes(app.printRoutes({ commonPrefix: false })).filter((route) =>
    route.url.startsWith("/api/v1/admin"),
  );
}

describe("the route table itself", () => {
  it("is readable, and contains the auth routes plus the probes", async () => {
    const { app } = await adminApp();
    const found = adminRoutes(app).map((r) => `${r.method} ${r.url}`);

    expect(found).toContain("POST /api/v1/admin/auth/login");
    expect(found).toContain("POST /api/v1/admin/auth/logout");
    expect(found).toContain("GET /api/v1/admin/auth/session");
    expect(found).toContain("GET /api/v1/admin/probe/:id");
    expect(found).toContain("DELETE /api/v1/admin/probe/:id");
  });
});

describe("every protected route", () => {
  it("answers 401 without a session", async () => {
    const { app } = await adminApp();
    const protectedRoutes = adminRoutes(app).filter(
      (route) => !PUBLIC_ADMIN_ROUTES.has(`${route.method} ${route.url}`),
    );

    expect(protectedRoutes.length).toBeGreaterThan(0);

    for (const route of protectedRoutes) {
      const response = await app.inject({
        method: route.method as "GET",
        url: concreteUrl(route.url),
        headers: ADMIN_HEADERS,
      });
      expect(
        response.statusCode,
        `${route.method} ${route.url} should be gated`,
      ).toBe(401);
    }
  });

  it("answers 401 for a made-up cookie", async () => {
    const { app } = await adminApp();

    const response = await app.inject({
      method: "GET",
      url: "/api/v1/admin/probe",
      headers: { cookie: `${adminCookieName(app.env)}=not-a-real-token` },
    });

    expect(response.statusCode).toBe(401);
    expect(response.json().error.code).toBe("UNAUTHORIZED");
  });

  it("serves the request once signed in", async () => {
    const { app } = await adminApp();
    const cookie = await loginAsAdmin(app);

    for (const url of ["/api/v1/admin/probe", "/api/v1/admin/probe/abc"]) {
      const response = await app.inject({ method: "GET", url, headers: { cookie } });
      expect(response.statusCode, url).toBe(200);
      expect(response.json().ok).toBe(true);
    }
  });

  it("hands the handler the resolved session", async () => {
    const { app, database } = await adminApp();
    const cookie = await loginAsAdmin(app);

    const response = await app.inject({
      method: "GET",
      url: "/api/v1/admin/whoami",
      headers: { cookie },
    });

    expect(response.json().sessionId).toBe((await database.db.select().from(adminSessions).limit(1))[0]?.id);
  });

  it("stops serving the moment the session is revoked", async () => {
    const { app, database } = await adminApp();
    const cookie = await loginAsAdmin(app);

    expect(
      (await app.inject({ method: "GET", url: "/api/v1/admin/probe", headers: { cookie } }))
        .statusCode,
    ).toBe(200);

    revokeAllSessions(database.db);

    expect(
      (await app.inject({ method: "GET", url: "/api/v1/admin/probe", headers: { cookie } }))
        .statusCode,
    ).toBe(401);
  });
});

/*
 * The gate lives inside an encapsulated child scope. If registerAdminRoutes
 * were ever wrapped in fastify-plugin, the hook would escape to the whole
 * application and every public form would start answering 401.
 */
describe("the gate does not escape its scope", () => {
  it("leaves the public form routes reachable without a cookie", async () => {
    const { app } = await adminApp();

    const response = await app.inject({
      method: "POST",
      url: "/api/v1/registrations",
      payload: {
        name: "Anna Berger",
        email: "anna@example.at",
        consent: true,
      },
    });

    expect(response.statusCode).not.toBe(401);
  });

  it("leaves the health probes reachable", async () => {
    const { app } = await adminApp();

    expect((await app.inject({ method: "GET", url: "/healthz" })).statusCode).toBe(200);
    expect((await app.inject({ method: "GET", url: "/readyz" })).statusCode).toBe(200);
  });

  /*
   * @fastify/cookie is registered on the admin scope, not the root, so the
   * public API stays cookie-free. Built here without buildTestApp so a probe
   * route can be added before ready().
   */
  it("leaves cookies unparsed outside the admin tree", async () => {
    const database = await openTestDatabase();
    const env = parseEnv({
      NODE_ENV: "test",
      LOG_LEVEL: "silent",
      CORS_ALLOWED_ORIGINS: "http://localhost:3000",
      DATABASE_URL: TEST_DATABASE_URL,
      ...(await adminEnv()),
    });
    const app = await buildApp({ env, database, migrate: true });

    try {
      app.get("/outside-admin", async (request) => ({
        parsed: request.cookies ? Object.keys(request.cookies) : null,
      }));
      await app.ready();

      const response = await app.inject({
        method: "GET",
        url: "/outside-admin",
        headers: { cookie: "anything=1" },
      });

      expect(response.json().parsed).toBeNull();
    } finally {
      await app.close();
      await database.close();
    }
  });
});
