/*
 * Proves end-to-end, against the REAL email transport factory (not the fake
 * `buildTestApp` substitutes in every other route test), that
 * EMAIL_TRANSPORT=disabled lets all four forms keep working: they still
 * validate, persist, and respond normally — they just never attempt to send
 * anything, and the row's email-status columns accurately reflect that
 * ("never attempted", not "sent" and not "failed").
 */
import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";

import { buildApp } from "../../src/app.js";
import { parseEnv } from "../../src/config/env.js";
import { type DatabaseHandle } from "../../src/db/client.js";
import { feedbackSubmissions, registrations, skillAssessments, waivers } from "../../src/db/schema.js";
import { TEST_MEDICAL_ENCRYPTION_KEY } from "../helpers/buildTestApp.js";
import { TEST_DATABASE_URL, openTestDatabase } from "../helpers/testDatabase.js";

let app: FastifyInstance | undefined;
let database: DatabaseHandle | undefined;

function notSpamTiming() {
  return { _t: String(Date.now() - 10_000) };
}

async function buildDisabledEmailApp(): Promise<FastifyInstance> {
  const env = parseEnv({
    NODE_ENV: "test",
    LOG_LEVEL: "silent",
    CORS_ALLOWED_ORIGINS: "http://localhost:3000",
    DATABASE_URL: TEST_DATABASE_URL,
    GUIDE_EMAIL: "guide@example.at",
    MAIL_FROM: "Norbert Mountain Guide <no-reply@example.at>",
    MEDICAL_ENCRYPTION_KEY: TEST_MEDICAL_ENCRYPTION_KEY,
    EMAIL_TRANSPORT: "disabled",
  });
  database = await openTestDatabase();
  // Deliberately NOT passing `emailTransport` — this exercises the real
  // createEmailTransport() factory picking "disabled" from EMAIL_TRANSPORT,
  // exactly as production boot does.
  app = await buildApp({ env, database, migrate: true });
  await app.ready();
  return app;
}

afterEach(async () => {
  await app?.close();
  await database?.close();
  app = undefined;
  database = undefined;
});

describe("EMAIL_TRANSPORT=disabled — registration", () => {
  it("still validates, persists, and responds 201, with email status columns showing nothing was sent or failed", async () => {
    const instance = await buildDisabledEmailApp();

    const response = await instance.inject({
      method: "POST",
      url: "/api/v1/registrations",
      payload: { name: "Anna Berger", email: "anna@example.at", consent: true, ...notSpamTiming() },
    });

    expect(response.statusCode).toBe(201);
    const { id } = response.json().data;
    const row = (await instance.db.select().from(registrations).where(eq(registrations.id, id)).limit(1))[0];
    expect(row).toBeDefined();
    expect(row?.notificationSentAt).toBeNull();
    expect(row?.autoresponseSentAt).toBeNull();
    expect(row?.emailError).toBeNull();
  });
});

describe("EMAIL_TRANSPORT=disabled — feedback", () => {
  it("still validates, persists, and responds 201, with email status columns showing nothing was sent or failed", async () => {
    const instance = await buildDisabledEmailApp();

    const response = await instance.inject({
      method: "POST",
      url: "/api/v1/feedback",
      payload: { name: "Anna", email: "anna@example.at", rating: "Excellent", ...notSpamTiming() },
    });

    expect(response.statusCode).toBe(201);
    const { id } = response.json().data;
    const row = (await instance.db.select().from(feedbackSubmissions).where(eq(feedbackSubmissions.id, id)).limit(1))[0];
    expect(row).toBeDefined();
    expect(row?.notificationSentAt).toBeNull();
    expect(row?.autoresponseSentAt).toBeNull();
    expect(row?.emailError).toBeNull();
  });
});

describe("EMAIL_TRANSPORT=disabled — skill assessment", () => {
  it("still validates, persists, and responds 201, with email status columns showing nothing was sent or failed", async () => {
    const instance = await buildDisabledEmailApp();

    const response = await instance.inject({
      method: "POST",
      url: "/api/v1/skill-assessments",
      payload: { name: "Anna Berger", email: "anna@example.at", ...notSpamTiming() },
    });

    expect(response.statusCode).toBe(201);
    const { id } = response.json().data;
    const row = (await instance.db.select().from(skillAssessments).where(eq(skillAssessments.id, id)).limit(1))[0];
    expect(row).toBeDefined();
    expect(row?.notificationSentAt).toBeNull();
    expect(row?.autoresponseSentAt).toBeNull();
    expect(row?.emailError).toBeNull();
  });
});

describe("EMAIL_TRANSPORT=disabled — waiver", () => {
  it("still validates, encrypts, persists, and responds 201, with email status columns showing nothing was sent or failed", async () => {
    const instance = await buildDisabledEmailApp();

    const response = await instance.inject({
      method: "POST",
      url: "/api/v1/waivers",
      payload: {
        name: "Anna Berger",
        "ec-name": "Felix Berger",
        "ec-phone": "+43 660 1234567",
        "ack-0": true,
        "ack-1": true,
        "ack-2": true,
        "ack-3": true,
        "ack-4": true,
        signature: "Anna Berger",
        ...notSpamTiming(),
      },
    });

    expect(response.statusCode).toBe(201);
    const { id } = response.json().data;
    const row = (await instance.db.select().from(waivers).where(eq(waivers.id, id)).limit(1))[0];
    expect(row).toBeDefined();
    expect(row?.notificationSentAt).toBeNull();
    expect(row?.emailError).toBeNull();
  });
});
