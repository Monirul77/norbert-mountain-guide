/*
 * Security regression tests: CORS allowlisting, the body-size limit,
 * per-form rate limiting (FORM_RATE_LIMIT / WAIVER_RATE_LIMIT from
 * src/lib/rateLimits.ts), and a database failure's error response. Also
 * proves end-to-end that a waiver's medical notes never reach the log
 * stream, even when a handler deliberately logs the submitted fields.
 *
 * Most tests here register a small throwaway route on a fully-configured
 * app, to exercise the exact plugins and configuration every real route runs
 * under without depending on any one form's specifics. Waiver immutability
 * (another security-relevant invariant) has its own dedicated coverage in
 * test/db.test.ts and test/routes/waiver.test.ts rather than being
 * duplicated here.
 *
 * The later blocks cover the admin portal's *boundaries* rather than its
 * behaviour: that switching it on leaves the public CORS policy exactly as it
 * was, that its own responses are outside that policy, that switching it off
 * removes it completely, and that a session cookie never reaches the log
 * stream. The portal's internals live in test/routes/admin/.
 */
import { PassThrough } from "node:stream";
import { afterEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";

import { buildApp } from "../src/app.js";
import { parseEnv } from "../src/config/env.js";
import { type DatabaseHandle } from "../src/db/client.js";
import { FORM_RATE_LIMIT, WAIVER_RATE_LIMIT } from "../src/lib/rateLimits.js";
import { redactSensitiveFields } from "../src/lib/logging.js";
import {
  ADMIN_HEADERS,
  adminEnv,
  TEST_ADMIN_PASSWORD,
  TEST_ADMIN_USERNAME,
  TEST_MEDICAL_ENCRYPTION_KEY,
} from "./helpers/buildTestApp.js";
import { TEST_DATABASE_URL, openTestDatabase } from "./helpers/testDatabase.js";

const ALLOWED_ORIGIN = "http://localhost:3000";

let app: FastifyInstance | undefined;
let database: DatabaseHandle | undefined;

/** Builds an app without calling ready(), so the test can still add routes. */
async function buildUnreadyApp(overrides: Partial<Parameters<typeof parseEnv>[0]> = {}) {
  const env = parseEnv({
    NODE_ENV: "test",
    LOG_LEVEL: "silent",
    CORS_ALLOWED_ORIGINS: ALLOWED_ORIGIN,
    DATABASE_URL: TEST_DATABASE_URL,
    ...overrides,
  });
  database = await openTestDatabase();
  app = await buildApp({ env, database, migrate: true });
  return app;
}

/**
 * The same thing with the admin portal switched on, ready to serve. Takes the
 * real credentials and the real static fixture, so what it builds is the
 * production wiring rather than a half-registered portal.
 */
async function buildAdminApp(
  overrides: Record<string, string> = {},
  loggerStream?: PassThrough,
) {
  const env = parseEnv({
    NODE_ENV: "test",
    LOG_LEVEL: loggerStream ? "info" : "silent",
    CORS_ALLOWED_ORIGINS: ALLOWED_ORIGIN,
    DATABASE_URL: TEST_DATABASE_URL,
    MEDICAL_ENCRYPTION_KEY: TEST_MEDICAL_ENCRYPTION_KEY,
    ...(await adminEnv()),
    ...overrides,
  });
  database = await openTestDatabase();
  app = await buildApp({
    env,
    database,
    migrate: true,
    ...(loggerStream ? { loggerStream } : {}),
  });
  await app.ready();
  return app;
}

afterEach(async () => {
  await app?.close();
  await database?.close();
  app = undefined;
  database = undefined;
});

describe("CORS allowlisting", () => {
  it("reflects an allowed origin on a simple request", async () => {
    const instance = await buildUnreadyApp();
    await instance.ready();

    const response = await instance.inject({
      method: "GET",
      url: "/healthz",
      headers: { origin: ALLOWED_ORIGIN },
    });

    expect(response.headers["access-control-allow-origin"]).toBe(ALLOWED_ORIGIN);
  });

  it("does not reflect a disallowed origin", async () => {
    const instance = await buildUnreadyApp();
    await instance.ready();

    const response = await instance.inject({
      method: "GET",
      url: "/healthz",
      headers: { origin: "https://evil.test" },
    });

    expect(response.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("does not grant a disallowed origin a successful preflight", async () => {
    const instance = await buildUnreadyApp();
    await instance.ready();

    const response = await instance.inject({
      method: "OPTIONS",
      url: "/healthz",
      headers: {
        origin: "https://evil.test",
        "access-control-request-method": "POST",
      },
    });

    expect(response.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("allows a legitimate preflight for an allowed origin", async () => {
    const instance = await buildUnreadyApp();
    await instance.ready();

    const response = await instance.inject({
      method: "OPTIONS",
      url: "/healthz",
      headers: {
        origin: ALLOWED_ORIGIN,
        "access-control-request-method": "POST",
      },
    });

    expect(response.headers["access-control-allow-origin"]).toBe(ALLOWED_ORIGIN);
  });

  it("never sets credentials: true — the API takes no cookies", async () => {
    const instance = await buildUnreadyApp();
    await instance.ready();

    const response = await instance.inject({
      method: "GET",
      url: "/healthz",
      headers: { origin: ALLOWED_ORIGIN },
    });

    expect(response.headers["access-control-allow-credentials"]).toBeUndefined();
  });
});

describe("request body size limit", () => {
  it("rejects a body over the 32KB limit with the standard error envelope", async () => {
    const instance = await buildUnreadyApp();
    instance.post("/__test/echo", async (request) => ({ received: true, body: request.body }));
    await instance.ready();

    const oversized = JSON.stringify({ blob: "x".repeat(40 * 1024) });
    const response = await instance.inject({
      method: "POST",
      url: "/__test/echo",
      headers: { "content-type": "application/json" },
      payload: oversized,
    });

    expect(response.statusCode).toBe(413);
    const body = response.json();
    expect(body.ok).toBe(false);
    expect(body.error.code).toBe("PAYLOAD_TOO_LARGE");
    expect(typeof body.requestId).toBe("string");
  });

  it("accepts a body comfortably under the limit", async () => {
    const instance = await buildUnreadyApp();
    instance.post("/__test/echo", async (request) => ({ received: true, body: request.body }));
    await instance.ready();

    const response = await instance.inject({
      method: "POST",
      url: "/__test/echo",
      headers: { "content-type": "application/json" },
      payload: JSON.stringify({ hello: "world" }),
    });

    expect(response.statusCode).toBe(200);
  });
});

describe("per-form rate limiting", () => {
  it("allows up to FORM_RATE_LIMIT.max requests, then 429s the next one", async () => {
    const instance = await buildUnreadyApp();
    instance.post(
      "/__test/form",
      { config: { rateLimit: FORM_RATE_LIMIT } },
      async () => ({ ok: true }),
    );
    await instance.ready();

    const max = FORM_RATE_LIMIT.max as number;
    for (let i = 0; i < max; i++) {
      const response = await instance.inject({ method: "POST", url: "/__test/form" });
      expect(response.statusCode).toBe(200);
    }

    const limited = await instance.inject({ method: "POST", url: "/__test/form" });
    expect(limited.statusCode).toBe(429);
    const body = limited.json();
    expect(body.ok).toBe(false);
    expect(body.error.code).toBe("RATE_LIMITED");
    expect(limited.headers["retry-after"]).toBeDefined();
  });

  it("enforces the tighter WAIVER_RATE_LIMIT independently of the form limit", async () => {
    const instance = await buildUnreadyApp();
    instance.post(
      "/__test/form",
      { config: { rateLimit: FORM_RATE_LIMIT } },
      async () => ({ ok: true }),
    );
    instance.post(
      "/__test/waiver",
      { config: { rateLimit: WAIVER_RATE_LIMIT } },
      async () => ({ ok: true }),
    );
    await instance.ready();

    const waiverMax = WAIVER_RATE_LIMIT.max as number;
    expect(waiverMax).toBeLessThan(FORM_RATE_LIMIT.max as number);

    for (let i = 0; i < waiverMax; i++) {
      const response = await instance.inject({ method: "POST", url: "/__test/waiver" });
      expect(response.statusCode).toBe(200);
    }

    const limited = await instance.inject({ method: "POST", url: "/__test/waiver" });
    expect(limited.statusCode).toBe(429);

    // The separate form route still has its own, unaffected quota.
    const stillFine = await instance.inject({ method: "POST", url: "/__test/form" });
    expect(stillFine.statusCode).toBe(200);
  });

  it("counts waiver and form requests in separate buckets per route", async () => {
    const instance = await buildUnreadyApp();
    instance.post(
      "/__test/form",
      { config: { rateLimit: FORM_RATE_LIMIT } },
      async () => ({ ok: true }),
    );
    instance.post(
      "/__test/waiver",
      { config: { rateLimit: WAIVER_RATE_LIMIT } },
      async () => ({ ok: true }),
    );
    await instance.ready();

    // Exhaust the waiver bucket only.
    const waiverMax = WAIVER_RATE_LIMIT.max as number;
    for (let i = 0; i < waiverMax; i++) {
      await instance.inject({ method: "POST", url: "/__test/waiver" });
    }
    const waiverLimited = await instance.inject({ method: "POST", url: "/__test/waiver" });
    expect(waiverLimited.statusCode).toBe(429);

    // The form bucket is untouched.
    const formResponse = await instance.inject({ method: "POST", url: "/__test/form" });
    expect(formResponse.statusCode).toBe(200);
  });
});

describe("waiver medical data is never logged", () => {
  it("does not appear in the log stream even when a handler logs the submitted fields", async () => {
    const chunks: Buffer[] = [];
    const sink = new PassThrough();
    sink.on("data", (chunk: Buffer) => chunks.push(chunk));

    const env = parseEnv({
      NODE_ENV: "test",
      LOG_LEVEL: "info",
      CORS_ALLOWED_ORIGINS: ALLOWED_ORIGIN,
      DATABASE_URL: TEST_DATABASE_URL,
    });
    database = await openTestDatabase();
    app = await buildApp({ env, database, migrate: true, loggerStream: sink });

    const secret = "has a severe nut allergy and takes daily medication";

    // Stands in for the Phase 5 waiver handler: logs a "submission received"
    // event using the field data, exactly as a real handler will want to for
    // operability — but routed through redactSensitiveFields() first.
    app.post("/__test/waiver-like", async (request) => {
      const body = request.body as Record<string, unknown>;
      request.log.info(
        { event: "submission.received", fields: redactSensitiveFields(body) },
        "submission received",
      );
      return { ok: true };
    });
    await app.ready();

    const response = await app.inject({
      method: "POST",
      url: "/__test/waiver-like",
      headers: { "content-type": "application/json" },
      payload: JSON.stringify({ name: "Anna", medical: secret }),
    });
    expect(response.statusCode).toBe(200);

    await app.close();
    app = undefined;

    const logOutput = Buffer.concat(chunks).toString("utf-8");
    expect(logOutput).not.toContain(secret);
    expect(logOutput).toContain("submission received");
    expect(logOutput).toContain("[redacted]");
  });

  it("never serializes the raw request body into the access log, regardless of content", async () => {
    const chunks: Buffer[] = [];
    const sink = new PassThrough();
    sink.on("data", (chunk: Buffer) => chunks.push(chunk));

    const env = parseEnv({
      NODE_ENV: "test",
      LOG_LEVEL: "info",
      CORS_ALLOWED_ORIGINS: ALLOWED_ORIGIN,
      DATABASE_URL: TEST_DATABASE_URL,
    });
    database = await openTestDatabase();
    app = await buildApp({ env, database, migrate: true, loggerStream: sink });
    app.post("/__test/plain", async () => ({ ok: true }));
    await app.ready();

    const secret = "another-secret-value-that-must-not-leak";
    await app.inject({
      method: "POST",
      url: "/__test/plain",
      headers: { "content-type": "application/json" },
      payload: JSON.stringify({ medical: secret }),
    });

    await app.close();
    app = undefined;

    const logOutput = Buffer.concat(chunks).toString("utf-8");
    expect(logOutput).not.toContain(secret);
  });
});

describe("database failures", () => {
  it("returns a generic 500 envelope, never a stack trace or driver message, when the DB is unreachable", async () => {
    const instance = await buildUnreadyApp();
    await instance.ready();

    // Simulate the database dying out from under an otherwise-healthy app —
    // e.g. the disk/volume disappearing, or the process running out of file
    // handles — by closing the connection a real route still expects to use.
    await database?.close();

    const response = await instance.inject({
      method: "POST",
      url: "/api/v1/registrations",
      headers: { "content-type": "application/json" },
      payload: JSON.stringify({ name: "Anna", email: "anna@example.at" }),
    });

    expect(response.statusCode).toBe(500);
    const body = response.json();
    expect(body.ok).toBe(false);
    expect(body.error.code).toBe("INTERNAL_ERROR");
    expect(body.error.message).toBe("Something went wrong. Please try again.");
    // Never the raw driver error: no Postgres SQLSTATE, no connection string,
    // no host/port, no relation name.
    expect(JSON.stringify(body)).not.toMatch(
      /postgres|errno|ECONNREFUSED|ENOTFOUND|relation|SQLSTATE|password|5432|closed|pool/i,
    );
    expect(typeof body.requestId).toBe("string");
  });

  it("keeps serving unrelated requests after one request hits a database failure", async () => {
    const instance = await buildUnreadyApp();
    await instance.ready();

    await database?.close();

    await instance.inject({
      method: "POST",
      url: "/api/v1/registrations",
      headers: { "content-type": "application/json" },
      payload: JSON.stringify({ name: "Anna", email: "anna@example.at" }),
    });

    // The process itself is still up and serving — a database failure on one
    // request must not crash the server or wedge the event loop.
    const health = await instance.inject({ method: "GET", url: "/healthz" });
    expect(health.statusCode).toBe(200);

    const ready = await instance.inject({ method: "GET", url: "/readyz" });
    expect(ready.statusCode).toBe(503);
  });
});

/* ------------------------------------------- the admin portal's boundary -- */

describe("the public CORS policy with the admin portal switched on", () => {
  /*
   * The portal registers a scope that removes CORS headers from its own
   * responses. Fastify encapsulation says that cannot reach the root context
   * — but "says" is not "is", and the four tests above would still pass with
   * the portal disabled, which is how they run everywhere else in this file.
   */
  it("still reflects an allowed origin on /healthz", async () => {
    const instance = await buildAdminApp();

    const response = await instance.inject({
      method: "GET",
      url: "/healthz",
      headers: { origin: ALLOWED_ORIGIN },
    });

    expect(response.statusCode).toBe(200);
    expect(response.headers["access-control-allow-origin"]).toBe(ALLOWED_ORIGIN);
  });

  it("still refuses a disallowed origin on a public form route", async () => {
    const instance = await buildAdminApp();

    const response = await instance.inject({
      method: "OPTIONS",
      url: "/api/v1/registrations",
      headers: { origin: "https://evil.test", "access-control-request-method": "POST" },
    });

    expect(response.headers["access-control-allow-origin"]).toBeUndefined();
  });
});

describe("the admin tree is outside the CORS policy entirely", () => {
  /*
   * Risk 7 in the plan: the public site's origin is allowlisted, so its
   * JavaScript can *issue* requests at /api/v1/admin/*. It cannot read the
   * replies as long as no `access-control-allow-origin` comes back — which is
   * what these assert, for the API scope and the static scope alike.
   *
   * Three other barriers stand in front of this one (SameSite=Strict, the
   * Origin check, the X-Admin-Request header). This is the one that holds
   * even if the request somehow arrives fully credentialed.
   */
  it.each([
    ["the session endpoint", "/api/v1/admin/auth/session"],
    ["a protected endpoint", "/api/v1/admin/stats"],
    ["an unknown admin path", "/api/v1/admin/nope"],
  ])("never echoes the allowed public origin on %s", async (_label, url) => {
    const instance = await buildAdminApp();

    const response = await instance.inject({
      method: "GET",
      url,
      headers: { origin: ALLOWED_ORIGIN },
    });

    expect(response.headers["access-control-allow-origin"]).toBeUndefined();
    expect(response.headers["access-control-allow-credentials"]).toBeUndefined();
  });

  it("never echoes it for the served interface either", async () => {
    const instance = await buildAdminApp();

    for (const url of ["/admin", "/admin/waivers", "/_next/static/css/0123456789abcdef.css"]) {
      const response = await instance.inject({
        method: "GET",
        url,
        headers: { origin: ALLOWED_ORIGIN },
      });

      expect(response.statusCode, url).toBe(200);
      expect(response.headers["access-control-allow-origin"], url).toBeUndefined();
    }
  });

  it("does not grant the public origin a usable preflight for the login route", async () => {
    const instance = await buildAdminApp();

    const response = await instance.inject({
      method: "OPTIONS",
      url: "/api/v1/admin/auth/login",
      headers: {
        origin: ALLOWED_ORIGIN,
        "access-control-request-method": "POST",
        // The header the portal requires on every call. It is deliberately
        // absent from the global allowedHeaders list, so a browser's
        // preflight for it cannot succeed.
        "access-control-request-headers": "x-admin-request",
      },
    });

    expect(response.headers["access-control-allow-headers"] ?? "").not.toContain(
      "x-admin-request",
    );
  });
});

describe("ADMIN_ENABLED=false removes the portal completely", () => {
  /*
   * The master switch is the simplest mitigation available for anything found
   * in the portal later: turn it off, redeploy, and the attack surface is
   * gone. Worth proving it actually is gone rather than merely unauthenticated.
   */
  it.each([
    ["GET", "/api/v1/admin/stats"],
    ["GET", "/api/v1/admin/auth/session"],
    ["POST", "/api/v1/admin/auth/login"],
    ["GET", "/admin"],
    ["GET", "/admin/waivers"],
    ["GET", "/admin.txt"],
    ["GET", "/_next/static/css/0123456789abcdef.css"],
  ])("answers %s %s with the ordinary 404 envelope", async (method, url) => {
    const instance = await buildUnreadyApp();
    await instance.ready();

    const response = await instance.inject({
      method: method as "GET" | "POST",
      url,
      headers: { ...ADMIN_HEADERS },
      ...(method === "POST"
        ? { payload: { username: TEST_ADMIN_USERNAME, password: TEST_ADMIN_PASSWORD } }
        : {}),
    });

    expect(response.statusCode).toBe(404);
    // Not a 401: there is nothing here to authenticate against, and saying so
    // tells a scanner nothing about whether a portal exists on this service.
    expect(response.json().error.code).toBe("NOT_FOUND");
  });

  it("leaves the public API working exactly as before", async () => {
    const instance = await buildUnreadyApp();
    await instance.ready();

    expect((await instance.inject({ method: "GET", url: "/healthz" })).statusCode).toBe(200);
  });
});

describe("the admin session cookie never reaches the log stream", () => {
  it("is absent from every line a full sign-in and request cycle writes", async () => {
    const chunks: Buffer[] = [];
    const sink = new PassThrough();
    sink.on("data", (chunk: Buffer) => chunks.push(chunk));

    const instance = await buildAdminApp({}, sink);

    const login = await instance.inject({
      method: "POST",
      url: "/api/v1/admin/auth/login",
      headers: { ...ADMIN_HEADERS },
      payload: { username: TEST_ADMIN_USERNAME, password: TEST_ADMIN_PASSWORD },
    });
    expect(login.statusCode).toBe(204);

    const cookie = login.cookies[0];
    expect(cookie?.value).toBeTruthy();
    const token = cookie?.value as string;

    // Use it, so the token travels inbound as a header as well as outbound in
    // Set-Cookie — the inbound direction is the one pino's `redact` covers.
    const session = await instance.inject({
      method: "GET",
      url: "/api/v1/admin/auth/session",
      headers: { ...ADMIN_HEADERS, cookie: `${cookie?.name}=${token}` },
    });
    expect(session.statusCode).toBe(200);

    // And a failed sign-in, whose handler has the plaintext password in hand.
    await instance.inject({
      method: "POST",
      url: "/api/v1/admin/auth/login",
      headers: { ...ADMIN_HEADERS },
      payload: { username: TEST_ADMIN_USERNAME, password: "the wrong passphrase entirely" },
    });

    await instance.close();
    app = undefined;

    const logOutput = Buffer.concat(chunks).toString("utf-8");
    expect(logOutput.length).toBeGreaterThan(0);
    expect(logOutput).not.toContain(token);
    expect(logOutput).not.toContain(TEST_ADMIN_PASSWORD);
    expect(logOutput).not.toContain("the wrong passphrase entirely");
  });

  it("redacts credential field names a handler logs deliberately", () => {
    const safe = redactSensitiveFields({
      username: "admin",
      password: "hunter2-but-much-longer",
      sessionToken: "s3cr3t-token-value",
      token: "another-token",
      medical: "nut allergy",
    });

    expect(safe.username).toBe("admin");
    expect(safe.password).toBe("[redacted]");
    expect(safe.sessionToken).toBe("[redacted]");
    expect(safe.token).toBe("[redacted]");
    expect(safe.medical).toBe("[redacted]");
  });
});

describe("request ids and reflected URLs", () => {
  /*
   * `x-request-id` is adopted verbatim as the request id, which then appears
   * in every log line for the request and in the error envelope. Both are
   * places an attacker-supplied string should not be able to do anything
   * interesting, so the accepted alphabet is narrow.
   */
  it("adopts a well-formed inbound request id", async () => {
    const instance = await buildUnreadyApp();
    await instance.ready();

    const response = await instance.inject({
      method: "GET",
      url: "/does-not-exist",
      headers: { "x-request-id": "01HQ8M4R.trace-7_id" },
    });

    expect(response.json().requestId).toBe("01HQ8M4R.trace-7_id");
  });

  it.each([
    ["a newline, for log injection", 'abc\n{"level":30,"msg":"forged"}'],
    ["angle brackets", "<script>alert(1)</script>"],
    ["a quote", 'a"b'],
    ["a space", "two words"],
    ["over 64 characters", "a".repeat(65)],
    ["empty", ""],
  ])("refuses %s and generates its own", async (_label, candidate) => {
    const instance = await buildUnreadyApp();
    await instance.ready();

    const response = await instance.inject({
      method: "GET",
      url: "/does-not-exist",
      headers: { "x-request-id": candidate },
    });

    const { requestId } = response.json();
    expect(requestId).not.toBe(candidate);
    expect(requestId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
  });

  it("truncates a long URL before reflecting it in the 404 envelope", async () => {
    const instance = await buildUnreadyApp();
    await instance.ready();

    const response = await instance.inject({
      method: "GET",
      url: `/${"x".repeat(2000)}`,
    });

    expect(response.statusCode).toBe(404);
    const { message } = response.json().error;
    expect(message.length).toBeLessThan(200);
    expect(message).toContain("…");
  });

  it("leaves an ordinary URL intact", async () => {
    const instance = await buildUnreadyApp();
    await instance.ready();

    const response = await instance.inject({ method: "GET", url: "/api/v1/nope" });

    expect(response.json().error.message).toBe("Route GET /api/v1/nope not found.");
  });
});
