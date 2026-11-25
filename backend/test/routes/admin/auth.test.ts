/*
 * Admin authentication: the login/logout/session routes, the cookie they
 * issue, the cross-site checks, and the throttle.
 *
 * Two assertions here are load-bearing rather than merely nice:
 *
 *   - a wrong password must write NO audit row (`audit_log` forbids DELETE,
 *     so anything written at attempt rate grows the database forever);
 *   - a lockout must write EXACTLY ONE, for the same reason.
 */
import { PassThrough } from "node:stream";
import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";

import { buildApp } from "../../../src/app.js";
import { parseEnv } from "../../../src/config/env.js";

import { adminLoginAttempts, adminSessions, auditLog } from "../../../src/db/schema.js";
import { hashSessionToken } from "../../../src/lib/adminSession.js";
import { adminCookieName } from "../../../src/modules/admin/admin.auth.js";
import {
  ADMIN_HEADERS,
  adminEnv,
  buildTestApp,
  loginAsAdmin,
  TEST_ADMIN_PASSWORD,
  TEST_ADMIN_USERNAME,
  type TestApp,
} from "../../helpers/buildTestApp.js";
import { TEST_DATABASE_URL, openTestDatabase } from "../../helpers/testDatabase.js";

const LOGIN = "/api/v1/admin/auth/login";
const LOGOUT = "/api/v1/admin/auth/logout";
const SESSION = "/api/v1/admin/auth/session";

let harness: TestApp | undefined;

afterEach(async () => {
  await harness?.close();
  harness = undefined;
});

async function adminApp(envOverrides: Record<string, string> = {}): Promise<TestApp> {
  harness = await buildTestApp(await adminEnv(envOverrides));
  return harness;
}

function login(app: TestApp["app"], payload: unknown, headers: Record<string, string> = {}) {
  return app.inject({
    method: "POST",
    url: LOGIN,
    headers: { ...ADMIN_HEADERS, ...headers },
    payload: payload as Record<string, unknown>,
  });
}

const CREDENTIALS = { username: TEST_ADMIN_USERNAME, password: TEST_ADMIN_PASSWORD };

describe("POST /auth/login", () => {
  it("accepts the configured credentials and issues a session", async () => {
    const { app, database } = await adminApp();

    const response = await login(app, CREDENTIALS);

    expect(response.statusCode).toBe(204);
    expect(response.body).toBe("");

    const row = (await database.db.select().from(adminSessions).limit(1))[0];
    expect(row).toBeDefined();
    expect(row?.revokedAt).toBeNull();
    expect(row?.ip).toBeTruthy();
  });

  it("sets a cookie the page cannot read and another site cannot trigger", async () => {
    const { app } = await adminApp();

    const response = await login(app, CREDENTIALS);
    const cookie = response.cookies.find((c) => c.name === adminCookieName(app.env));

    expect(cookie).toBeDefined();
    expect(cookie?.httpOnly).toBe(true);
    expect(cookie?.sameSite).toBe("Strict");
    expect(cookie?.path).toBe("/");
    expect(cookie?.domain).toBeUndefined();
    // Not production, so no Secure — see the __Host- test further down.
    expect(cookie?.secure).toBeFalsy();
  });

  it("stores only the hash of the token it handed out", async () => {
    const { app, database } = await adminApp();

    const response = await login(app, CREDENTIALS);
    const token = response.cookies.find((c) => c.name === adminCookieName(app.env))?.value;
    expect(token).toBeTruthy();

    const row = (await database.db.select().from(adminSessions).limit(1))[0];
    expect(row?.tokenSha256).toBe(hashSessionToken(token as string));
    expect(JSON.stringify(row)).not.toContain(token);
  });

  it("writes one admin_login audit row", async () => {
    const { app, database } = await adminApp();
    await login(app, CREDENTIALS);

    const rows = await database.db.select().from(auditLog);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.action).toBe("admin_login");
    expect(rows[0]?.actor).toBe(TEST_ADMIN_USERNAME);
    expect(rows[0]?.tableName).toBe("admin_sessions");
  });

  it("revokes any session that was already live", async () => {
    const { app, database } = await adminApp();

    const first = await loginAsAdmin(app);
    await loginAsAdmin(app);

    const rows = await database.db.select().from(adminSessions);
    expect(rows).toHaveLength(2);
    expect(rows.filter((r) => r.revokedAt === null)).toHaveLength(1);

    const probe = await app.inject({ method: "GET", url: SESSION, headers: { cookie: first } });
    expect(probe.statusCode).toBe(401);
  });
});

describe("rejected sign-ins", () => {
  it.each([
    ["the wrong password", { username: TEST_ADMIN_USERNAME, password: "not the password" }],
    ["an unknown username", { username: "someone-else", password: TEST_ADMIN_PASSWORD }],
    ["both wrong", { username: "someone-else", password: "nope" }],
  ])("rejects %s with a flat message and no field errors", async (_label, payload) => {
    const { app } = await adminApp();

    const response = await login(app, payload);
    const body = response.json();

    expect(response.statusCode).toBe(401);
    expect(body.ok).toBe(false);
    expect(body.error.code).toBe("UNAUTHORIZED");
    expect(body.error.message).toBe("Invalid credentials.");
    expect(body.error.fieldErrors).toBeUndefined();
    expect(response.cookies).toHaveLength(0);
  });

  it("does not distinguish a malformed body from bad credentials", async () => {
    const { app } = await adminApp();

    for (const payload of [{}, { username: "" }, { username: "a", password: "" }, []]) {
      const response = await login(app, payload);
      expect(response.statusCode).toBeGreaterThanOrEqual(400);
      expect(response.json().error.message).toBe("Invalid credentials.");
      expect(response.json().error.fieldErrors).toBeUndefined();
    }
  });

  /*
   * audit_log forbids DELETE, so a row per failed attempt would be an
   * unbounded, unprunable growth vector reachable by anyone.
   */
  it("writes no audit row for a failed attempt", async () => {
    const { app, database } = await adminApp();

    await login(app, { username: TEST_ADMIN_USERNAME, password: "wrong" });
    await login(app, { username: "nobody", password: "wrong" });

    expect(await database.db.select().from(auditLog)).toHaveLength(0);
    // The attempt is still counted — just in the prunable table.
    expect(await database.db.select().from(adminLoginAttempts)).toHaveLength(2);
  });

  it("creates no session", async () => {
    const { app, database } = await adminApp();
    await login(app, { username: TEST_ADMIN_USERNAME, password: "wrong" });
    expect(await database.db.select().from(adminSessions)).toHaveLength(0);
  });

  it("forgets the failed attempts once the real password succeeds", async () => {
    const { app, database } = await adminApp();

    await login(app, { username: TEST_ADMIN_USERNAME, password: "wrong" });
    await login(app, CREDENTIALS);

    expect(await database.db.select().from(adminLoginAttempts)).toHaveLength(0);
  });
});

describe("the lockout", () => {
  it("locks the IP out after five failures and records the event exactly once", async () => {
    const { app, database } = await adminApp();
    const wrong = { username: TEST_ADMIN_USERNAME, password: "wrong" };

    for (let i = 0; i < 5; i++) {
      expect((await login(app, wrong)).statusCode).toBe(401);
    }

    const locked = await login(app, wrong);
    expect(locked.statusCode).toBe(429);
    expect(locked.json().error.code).toBe("RATE_LIMITED");

    // Two more while locked out must not each add a row.
    await login(app, wrong);
    await login(app, wrong);

    const lockouts = await database.db
      .select()
      .from(auditLog)
      .where(eq(auditLog.action, "admin_login_locked_out"));
    expect(lockouts).toHaveLength(1);
    expect(lockouts[0]?.reason).toMatch(/failed sign-in attempts/);
  });

  it("refuses the correct password while locked out", async () => {
    const { app } = await adminApp();

    for (let i = 0; i < 5; i++) {
      await login(app, { username: TEST_ADMIN_USERNAME, password: "wrong" });
    }

    expect((await login(app, CREDENTIALS)).statusCode).toBe(429);
  });
});

describe("the cross-site checks", () => {
  it.each([
    ["no Origin header", { origin: undefined }],
    ["a foreign Origin", { origin: "https://evil.example" }],
    ["the public site's own allowed origin", { origin: "http://localhost:3000" }],
    ["no X-Admin-Request header", { "x-admin-request": undefined }],
    ["the wrong X-Admin-Request value", { "x-admin-request": "0" }],
  ])("rejects a login with %s", async (_label, override) => {
    const { app } = await adminApp();

    const headers: Record<string, string> = { ...ADMIN_HEADERS };
    for (const [key, value] of Object.entries(override)) {
      if (value === undefined) delete headers[key];
      else headers[key] = value;
    }

    const response = await app.inject({ method: "POST", url: LOGIN, headers, payload: CREDENTIALS });

    expect(response.statusCode).toBe(403);
    expect(response.json().error.code).toBe("FORBIDDEN");
    expect(response.cookies).toHaveLength(0);
  });

  it("applies the same checks to logout", async () => {
    const { app } = await adminApp();
    const cookie = await loginAsAdmin(app);

    const response = await app.inject({
      method: "POST",
      url: LOGOUT,
      headers: { cookie, origin: "https://evil.example", "x-admin-request": "1" },
    });

    expect(response.statusCode).toBe(403);
  });

  it("never echoes a CORS origin, even the allowed public one", async () => {
    const { app } = await adminApp();

    const response = await app.inject({
      method: "POST",
      url: LOGIN,
      headers: { ...ADMIN_HEADERS, origin: "http://localhost:3000" },
      payload: CREDENTIALS,
    });

    expect(response.headers["access-control-allow-origin"]).toBeUndefined();
    expect(response.headers["access-control-allow-credentials"]).toBeUndefined();
  });

  /*
   * The third structural barrier, and the reason the preflight is worth an
   * assertion of its own: the global CORS policy lists only content-type and
   * x-request-id, so a cross-origin page asking to send X-Admin-Request is
   * refused at the preflight and never issues the real request at all. It
   * also advertises no allow-credentials, so the cookie could not ride along
   * even if it did.
   */
  it("refuses the X-Admin-Request header at the CORS preflight", async () => {
    const { app } = await adminApp();

    const response = await app.inject({
      method: "OPTIONS",
      url: LOGIN,
      headers: {
        origin: "http://localhost:3000",
        "access-control-request-method": "POST",
        "access-control-request-headers": "content-type,x-admin-request",
      },
    });

    expect(response.headers["access-control-allow-headers"]).not.toContain("x-admin-request");
    expect(response.headers["access-control-allow-credentials"]).toBeUndefined();
  });

  it("marks admin responses uncacheable", async () => {
    const { app } = await adminApp();
    const response = await login(app, CREDENTIALS);
    expect(response.headers["cache-control"]).toBe("no-store");
  });
});

describe("GET /auth/session", () => {
  it("answers 401 with no cookie", async () => {
    const { app } = await adminApp();

    const response = await app.inject({ method: "GET", url: SESSION });

    expect(response.statusCode).toBe(401);
    expect(response.json().error.code).toBe("UNAUTHORIZED");
  });

  it("answers 401 and clears the cookie when the token is unknown", async () => {
    const { app } = await adminApp();

    const response = await app.inject({
      method: "GET",
      url: SESSION,
      headers: { cookie: `${adminCookieName(app.env)}=made-up-token` },
    });

    expect(response.statusCode).toBe(401);
    expect(response.cookies[0]?.value).toBe("");
  });

  it("reports the signed-in user and the absolute expiry", async () => {
    const { app } = await adminApp();
    const cookie = await loginAsAdmin(app);

    const response = await app.inject({ method: "GET", url: SESSION, headers: { cookie } });
    const body = response.json();

    expect(response.statusCode).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.data.username).toBe(TEST_ADMIN_USERNAME);
    expect(body.data.expiresAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it("needs no X-Admin-Request header, being a safe method", async () => {
    const { app } = await adminApp();
    const cookie = await loginAsAdmin(app);

    const response = await app.inject({ method: "GET", url: SESSION, headers: { cookie } });
    expect(response.statusCode).toBe(200);
  });
});

describe("POST /auth/logout", () => {
  it("revokes the session server-side and clears the cookie", async () => {
    const { app, database } = await adminApp();
    const cookie = await loginAsAdmin(app);

    const response = await app.inject({
      method: "POST",
      url: LOGOUT,
      headers: { ...ADMIN_HEADERS, cookie },
    });

    expect(response.statusCode).toBe(204);
    expect(response.cookies[0]?.value).toBe("");
    expect((await database.db.select().from(adminSessions).limit(1))[0]?.revokedAt).not.toBeNull();

    const probe = await app.inject({ method: "GET", url: SESSION, headers: { cookie } });
    expect(probe.statusCode).toBe(401);
  });

  it("writes an admin_logout audit row", async () => {
    const { app, database } = await adminApp();
    const cookie = await loginAsAdmin(app);

    await app.inject({ method: "POST", url: LOGOUT, headers: { ...ADMIN_HEADERS, cookie } });

    const actions = (await database.db
      .select()
      .from(auditLog)
      )
      .map((row) => row.action);
    expect(actions).toEqual(["admin_login", "admin_logout"]);
  });

  /*
   * Deliberately not behind requireAdmin: a browser holding a dead cookie
   * must still be able to get rid of it, or the portal looks stuck.
   */
  it("succeeds and clears the cookie even with no session at all", async () => {
    const { app } = await adminApp();

    const response = await app.inject({ method: "POST", url: LOGOUT, headers: ADMIN_HEADERS });

    expect(response.statusCode).toBe(204);
    expect(response.cookies[0]?.value).toBe("");
  });

  it("is not reachable by GET", async () => {
    const { app } = await adminApp();
    const response = await app.inject({ method: "GET", url: LOGOUT, headers: ADMIN_HEADERS });
    expect(response.statusCode).toBe(404);
  });
});

describe("password rotation", () => {
  it("invalidates a live session when ADMIN_PASSWORD_HASH changes", async () => {
    const first = await buildTestApp(await adminEnv());
    const cookie = await loginAsAdmin(first.app);
    // Lift the session row out before the first app's database goes away.
    const row = (await first.database.db.select().from(adminSessions).limit(1))[0];
    await first.close();

    // A second deployment with a different password, same session row.
    const { hashAdminPassword } = await import("../../../src/lib/adminPassword.js");
    harness = await buildTestApp(
      await adminEnv({ ADMIN_PASSWORD_HASH: await hashAdminPassword("an entirely new passphrase") }),
    );
    await harness.database.db
      .insert(adminSessions)
      .values(row as typeof adminSessions.$inferInsert);

    const probe = await harness.app.inject({
      method: "GET",
      url: SESSION,
      headers: { cookie },
    });
    expect(probe.statusCode).toBe(401);
  });
});

describe("ADMIN_ENABLED=false", () => {
  it("registers nothing: every admin path is an ordinary 404", async () => {
    harness = await buildTestApp();

    for (const [method, url] of [
      ["POST", LOGIN],
      ["POST", LOGOUT],
      ["GET", SESSION],
    ] as const) {
      const response = await harness.app.inject({ method, url, headers: ADMIN_HEADERS });
      expect(response.statusCode).toBe(404);
      expect(response.json().error.code).toBe("NOT_FOUND");
    }
  });
});

/*
 * Built without buildTestApp, which pins NODE_ENV=test: the cookie's name and
 * its Secure flag are exactly what differs in production, so this has to run
 * through a genuinely production-parsed environment.
 */
describe("in production", () => {
  async function productionApp(stream?: NodeJS.WritableStream) {
    const env = parseEnv({
      NODE_ENV: "production",
      // Only the test that captures the stream wants output.
      LOG_LEVEL: stream ? "info" : "silent",
      CORS_ALLOWED_ORIGINS: "https://example.at",
      DATABASE_URL: TEST_DATABASE_URL,
      EMAIL_TRANSPORT: "smtp",
      MAIL_HOST: "smtp.example.at",
      MAIL_FROM: "Norbert <no-reply@example.at>",
      GUIDE_EMAIL: "guide@example.at",
      MEDICAL_ENCRYPTION_KEY: Buffer.alloc(32, 7).toString("base64"),
      TRUST_PROXY: "loopback, linklocal, uniquelocal",
      ...(await adminEnv({ ADMIN_ORIGIN: "https://api.example.at" })),
    });
    const database = await openTestDatabase();
    const app = await buildApp({
      env,
      database,
      migrate: true,
      ...(stream ? { loggerStream: stream } : {}),
    });
    await app.ready();
    return { app, database, env };
  }

  it("issues a __Host- prefixed, Secure cookie", async () => {
    const { app, database } = await productionApp();

    try {
      const response = await app.inject({
        method: "POST",
        url: LOGIN,
        headers: { origin: "https://api.example.at", "x-admin-request": "1" },
        payload: CREDENTIALS,
      });

      expect(response.statusCode).toBe(204);
      const cookie = response.cookies[0];
      // The browser enforces all three of these for a __Host- cookie, so the
      // prefix is what keeps them from being quietly dropped later.
      expect(cookie?.name).toBe("__Host-admin_session");
      expect(cookie?.secure).toBe(true);
      expect(cookie?.path).toBe("/");
      expect(cookie?.domain).toBeUndefined();
    } finally {
      await app.close();
      await database.close();
    }
  });

  it("never writes the session token to the log stream", async () => {
    const chunks: Buffer[] = [];
    const sink = new PassThrough();
    sink.on("data", (chunk: Buffer) => chunks.push(chunk));

    const { app, database } = await productionApp(sink);

    try {
      const headers = { origin: "https://api.example.at", "x-admin-request": "1" };
      const response = await app.inject({ method: "POST", url: LOGIN, headers, payload: CREDENTIALS });
      const token = response.cookies[0]?.value as string;
      expect(token).toBeTruthy();

      // Drive a request that actually carries the cookie back.
      await app.inject({
        method: "GET",
        url: SESSION,
        headers: { cookie: `__Host-admin_session=${token}` },
      });

      await new Promise((resolve) => setImmediate(resolve));
      const logged = Buffer.concat(chunks).toString("utf8");

      expect(logged).not.toContain(token);
      expect(logged).not.toContain(TEST_ADMIN_PASSWORD);
      // Proves the stream was actually capturing something.
      expect(logged).toContain("admin signed in");
    } finally {
      await app.close();
      await database.close();
    }
  });
});
