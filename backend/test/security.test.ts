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
 */
import { PassThrough } from "node:stream";
import { afterEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";

import { buildApp } from "../src/app.js";
import { parseEnv } from "../src/config/env.js";
import { openDatabase, type DatabaseHandle } from "../src/db/client.js";
import { FORM_RATE_LIMIT, WAIVER_RATE_LIMIT } from "../src/lib/rateLimits.js";
import { redactSensitiveFields } from "../src/lib/logging.js";

const ALLOWED_ORIGIN = "http://localhost:3000";

let app: FastifyInstance | undefined;
let database: DatabaseHandle | undefined;

/** Builds an app without calling ready(), so the test can still add routes. */
async function buildUnreadyApp(overrides: Partial<Parameters<typeof parseEnv>[0]> = {}) {
  const env = parseEnv({
    NODE_ENV: "test",
    LOG_LEVEL: "silent",
    CORS_ALLOWED_ORIGINS: ALLOWED_ORIGIN,
    DATABASE_URL: ":memory:",
    ...overrides,
  });
  database = openDatabase(":memory:");
  app = await buildApp({ env, database, migrate: true });
  return app;
}

afterEach(async () => {
  await app?.close();
  database?.close();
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
      DATABASE_URL: ":memory:",
    });
    database = openDatabase(":memory:");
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
      DATABASE_URL: ":memory:",
    });
    database = openDatabase(":memory:");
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
    database?.close();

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
    // Never the raw driver error (e.g. "database is closed" / a file path).
    expect(JSON.stringify(body)).not.toMatch(/sqlite|errno|ENOENT|closed/i);
    expect(typeof body.requestId).toBe("string");
  });

  it("keeps serving unrelated requests after one request hits a database failure", async () => {
    const instance = await buildUnreadyApp();
    await instance.ready();

    database?.close();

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
