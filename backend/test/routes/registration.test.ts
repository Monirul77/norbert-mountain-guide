import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";

import { registrations } from "../../src/db/schema.js";
import { FORM_RATE_LIMIT } from "../../src/lib/rateLimits.js";
import { buildTestApp, type TestApp } from "../helpers/buildTestApp.js";

const URL = "/api/v1/registrations";

const validBody = {
  name: "Anna Berger",
  email: "anna@example.at",
  phone: "+43 660 1234567",
  expedition: "Mont Blanc",
  dates: "Late February 2026",
  group: "2 people",
  experience: "Some experience",
  message: "Looking forward to it.",
  consent: true,
};

/** Comfortably over honeypot's MIN_FORM_FILL_MS, so a legit test post never trips it by accident. */
function notSpamTiming() {
  return { _t: String(Date.now() - 10_000) };
}

let testApp: TestApp | undefined;

afterEach(async () => {
  await testApp?.close();
  testApp = undefined;
});

async function countRows(app: TestApp["app"]): Promise<number> {
  return (await app.db.select().from(registrations)).length;
}

describe("POST /api/v1/registrations — persistence", () => {
  it("returns 201 with the success envelope", async () => {
    testApp = await buildTestApp();
    const response = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { ...validBody, ...notSpamTiming() },
    });

    expect(response.statusCode).toBe(201);
    const body = response.json();
    expect(body.ok).toBe(true);
    expect(typeof body.data.id).toBe("string");
    expect(typeof body.data.submittedAt).toBe("string");
    expect(typeof body.data.message).toBe("string");
  });

  it("persists a row with every field correctly mapped", async () => {
    testApp = await buildTestApp();
    const response = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { ...validBody, ...notSpamTiming() },
    });
    const { id } = response.json().data;

    const row = (await testApp.app.db.select().from(registrations).where(eq(registrations.id, id)).limit(1))[0];
    expect(row).toMatchObject({
      name: "Anna Berger",
      email: "anna@example.at",
      phone: "+43 660 1234567",
      expedition: "Mont Blanc",
      preferredDates: "Late February 2026",
      groupSize: "2 people",
      experienceLevel: "Some experience",
      message: "Looking forward to it.",
      contactConsent: true,
    });
  });

  it("records the submission IP and user agent", async () => {
    testApp = await buildTestApp();
    const response = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { ...validBody, ...notSpamTiming() },
      headers: { "user-agent": "vitest-agent/1.0" },
    });
    const { id } = response.json().data;

    const row = (await testApp.app.db.select().from(registrations).where(eq(registrations.id, id)).limit(1))[0];
    expect(row?.userAgent).toBe("vitest-agent/1.0");
    expect(row?.submissionIp).toBeTruthy();
  });

  it("defaults contactConsent to false when the checkbox was unticked", async () => {
    testApp = await buildTestApp();
    const { consent: _consent, ...withoutConsent } = validBody;
    const response = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { ...withoutConsent, ...notSpamTiming() },
    });
    const { id } = response.json().data;

    const row = (await testApp.app.db.select().from(registrations).where(eq(registrations.id, id)).limit(1))[0];
    expect(row?.contactConsent).toBe(false);
  });
});

describe("POST /api/v1/registrations — validation", () => {
  it("returns 422 with fieldErrors keyed by wire field name", async () => {
    testApp = await buildTestApp();
    const response = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { email: "not-an-email" },
    });

    expect(response.statusCode).toBe(422);
    const body = response.json();
    expect(body.ok).toBe(false);
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(body.error.fieldErrors).toHaveProperty("name");
    expect(body.error.fieldErrors).toHaveProperty("email");
    expect(typeof body.requestId).toBe("string");
  });

  it("rejects a group size outside the closed enum", async () => {
    testApp = await buildTestApp();
    const response = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { ...validBody, group: "A dozen people" },
    });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.fieldErrors).toHaveProperty("group");
  });

  it("does not persist a row when validation fails", async () => {
    testApp = await buildTestApp();
    await testApp.app.inject({ method: "POST", url: URL, payload: { email: "nope" } });
    expect(await countRows(testApp.app)).toBe(0);
  });

  it("accepts an expedition not in the known list — the field is deliberately flexible", async () => {
    testApp = await buildTestApp();
    const response = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { ...validBody, expedition: "A Brand New Expedition", ...notSpamTiming() },
    });
    expect(response.statusCode).toBe(201);
  });
});

describe("POST /api/v1/registrations — email", () => {
  it("sends the guide notification and the user confirmation on success", async () => {
    testApp = await buildTestApp();
    await testApp.app.inject({ method: "POST", url: URL, payload: { ...validBody, ...notSpamTiming() } });

    expect(testApp.email.sent).toHaveLength(2);
    const [guide, user] = testApp.email.sent;
    expect(guide?.to).toBe("guide@example.at");
    expect(guide?.replyTo).toBe("anna@example.at");
    expect(user?.to).toBe("anna@example.at");
    expect(user?.replyTo).toBe("guide@example.at");
  });

  it("marks notificationSentAt and autoresponseSentAt when both emails succeed", async () => {
    testApp = await buildTestApp();
    const response = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { ...validBody, ...notSpamTiming() },
    });
    const { id } = response.json().data;

    const row = (await testApp.app.db.select().from(registrations).where(eq(registrations.id, id)).limit(1))[0];
    expect(row?.notificationSentAt).toBeTruthy();
    expect(row?.autoresponseSentAt).toBeTruthy();
    expect(row?.emailError).toBeNull();
  });

  it("still returns 201 and persists the row when the guide notification fails to send", async () => {
    testApp = await buildTestApp();
    testApp.email.failFor.set("guide@example.at", "SMTP connection refused");

    const response = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { ...validBody, ...notSpamTiming() },
    });

    expect(response.statusCode).toBe(201);
    const { id } = response.json().data;
    const row = (await testApp.app.db.select().from(registrations).where(eq(registrations.id, id)).limit(1))[0];
    expect(row?.notificationSentAt).toBeNull();
    expect(row?.autoresponseSentAt).toBeTruthy(); // the other email still went out
    expect(row?.emailError).toContain("SMTP connection refused");
  });

  it("still returns 201 and persists the row when the user confirmation fails to send", async () => {
    testApp = await buildTestApp();
    testApp.email.failFor.set("anna@example.at", "mailbox full");

    const response = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { ...validBody, ...notSpamTiming() },
    });

    expect(response.statusCode).toBe(201);
    const { id } = response.json().data;
    const row = (await testApp.app.db.select().from(registrations).where(eq(registrations.id, id)).limit(1))[0];
    expect(row?.notificationSentAt).toBeTruthy();
    expect(row?.autoresponseSentAt).toBeNull();
    expect(row?.emailError).toContain("mailbox full");
  });
});

describe("POST /api/v1/registrations — spam handling", () => {
  it("returns the ordinary success envelope but persists nothing when the honeypot is filled", async () => {
    testApp = await buildTestApp();
    const response = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { ...validBody, website: "http://spam.example", ...notSpamTiming() },
    });

    expect(response.statusCode).toBe(201);
    expect(response.json().ok).toBe(true);
    expect(await countRows(testApp.app)).toBe(0);
  });

  it("persists nothing when the submission completes too quickly", async () => {
    testApp = await buildTestApp();
    const response = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { ...validBody, _t: String(Date.now() - 100) },
    });

    expect(response.statusCode).toBe(201);
    expect(await countRows(testApp.app)).toBe(0);
  });

  it("sends no email for a spam submission", async () => {
    testApp = await buildTestApp();
    await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { ...validBody, website: "spam", ...notSpamTiming() },
    });
    expect(testApp.email.sent).toHaveLength(0);
  });
});

describe("POST /api/v1/registrations — rate limiting", () => {
  it("allows up to FORM_RATE_LIMIT.max submissions then 429s the next one", async () => {
    testApp = await buildTestApp();
    const max = FORM_RATE_LIMIT.max as number;

    for (let i = 0; i < max; i++) {
      const response = await testApp.app.inject({
        method: "POST",
        url: URL,
        payload: { ...validBody, email: `anna${i}@example.at`, ...notSpamTiming() },
      });
      expect(response.statusCode).toBe(201);
    }

    const limited = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { ...validBody, ...notSpamTiming() },
    });
    expect(limited.statusCode).toBe(429);
    expect(limited.json().error.code).toBe("RATE_LIMITED");
  });
});
