/*
 * Proves end-to-end, against the REAL waiver route (not a stand-in), that
 * submitting medical information never results in that text reaching the
 * log stream — extending the general mechanism test3's security.test.ts
 * already covers to the actual production code path added in Phase 5.
 */
import { PassThrough } from "node:stream";
import { afterEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";

import { buildApp } from "../../src/app.js";
import { parseEnv } from "../../src/config/env.js";
import { type DatabaseHandle } from "../../src/db/client.js";
import { createFakeEmailTransport } from "../helpers/fakeEmailTransport.js";
import { TEST_MEDICAL_ENCRYPTION_KEY } from "../helpers/buildTestApp.js";
import { TEST_DATABASE_URL, openTestDatabase } from "../helpers/testDatabase.js";

const MEDICAL_SECRET = "has a rare clotting disorder and takes daily anticoagulants";

const validBody = {
  name: "Anna Berger",
  "ec-name": "Felix Berger",
  "ec-phone": "+43 660 1234567",
  medical: MEDICAL_SECRET,
  "ack-0": true,
  "ack-1": true,
  "ack-2": true,
  "ack-3": true,
  "ack-4": true,
  signature: "Anna Berger",
  _t: String(Date.now() - 10_000),
};

let app: FastifyInstance | undefined;
let database: DatabaseHandle | undefined;

afterEach(async () => {
  await app?.close();
  await database?.close();
  app = undefined;
  database = undefined;
});

describe("the real waiver route never logs medical text", () => {
  it("submits successfully while the captured log stream contains no trace of the secret", async () => {
    const chunks: Buffer[] = [];
    const sink = new PassThrough();
    sink.on("data", (chunk: Buffer) => chunks.push(chunk));

    const env = parseEnv({
      NODE_ENV: "test",
      LOG_LEVEL: "info",
      CORS_ALLOWED_ORIGINS: "http://localhost:3000",
      DATABASE_URL: TEST_DATABASE_URL,
      GUIDE_EMAIL: "guide@example.at",
      MAIL_FROM: "Norbert Mountain Guide <no-reply@example.at>",
      MEDICAL_ENCRYPTION_KEY: TEST_MEDICAL_ENCRYPTION_KEY,
    });

    database = await openTestDatabase();
    const email = createFakeEmailTransport();
    app = await buildApp({ env, database, migrate: true, emailTransport: email, loggerStream: sink });

    const response = await app.inject({
      method: "POST",
      url: "/api/v1/waivers",
      payload: validBody,
    });
    expect(response.statusCode).toBe(201);

    await app.close();
    app = undefined;

    const logOutput = Buffer.concat(chunks).toString("utf-8");
    expect(logOutput).not.toContain(MEDICAL_SECRET);

    // Also confirm the email captured by the fake transport is clean — the
    // route really did run the full encrypt/persist/email sequence, not a
    // short-circuited path that merely skipped logging.
    expect(email.sent).toHaveLength(1);
    expect(JSON.stringify(email.sent[0])).not.toContain(MEDICAL_SECRET);
  });

  it("keeps the secret out of the log even when validation fails on the same request", async () => {
    const chunks: Buffer[] = [];
    const sink = new PassThrough();
    sink.on("data", (chunk: Buffer) => chunks.push(chunk));

    const env = parseEnv({
      NODE_ENV: "test",
      LOG_LEVEL: "info",
      CORS_ALLOWED_ORIGINS: "http://localhost:3000",
      DATABASE_URL: TEST_DATABASE_URL,
      MEDICAL_ENCRYPTION_KEY: TEST_MEDICAL_ENCRYPTION_KEY,
    });

    database = await openTestDatabase();
    const email = createFakeEmailTransport();
    app = await buildApp({ env, database, migrate: true, emailTransport: email, loggerStream: sink });

    // Missing ec-name/ec-phone/signature -> a 422, but the body (containing
    // the medical secret) must still never be logged.
    const response = await app.inject({
      method: "POST",
      url: "/api/v1/waivers",
      payload: { name: "Anna", medical: MEDICAL_SECRET, _t: String(Date.now() - 10_000) },
    });
    expect(response.statusCode).toBe(422);

    await app.close();
    app = undefined;

    const logOutput = Buffer.concat(chunks).toString("utf-8");
    expect(logOutput).not.toContain(MEDICAL_SECRET);
  });
});
