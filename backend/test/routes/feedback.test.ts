import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";

import { feedbackSubmissions } from "../../src/db/schema.js";
import { FORM_RATE_LIMIT } from "../../src/lib/rateLimits.js";
import { buildTestApp, type TestApp } from "../helpers/buildTestApp.js";

const URL = "/api/v1/feedback";

const withEmailBody = {
  name: "Anna",
  email: "anna@example.at",
  expedition: "Matterhorn",
  rating: "Excellent",
  positives: "Everything.",
  improvements: "Nothing.",
  recommend: "Yes, definitely",
  testimonial: true,
};

function notSpamTiming() {
  return { _t: String(Date.now() - 10_000) };
}

let testApp: TestApp | undefined;

afterEach(async () => {
  await testApp?.close();
  testApp = undefined;
});

async function countRows(app: TestApp["app"]): Promise<number> {
  return (await app.db.select().from(feedbackSubmissions)).length;
}

describe("POST /api/v1/feedback — persistence", () => {
  it("accepts a completely empty submission — nothing is required on this form", async () => {
    testApp = await buildTestApp();
    const response = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { ...notSpamTiming() },
    });
    expect(response.statusCode).toBe(201);
    expect(await countRows(testApp.app)).toBe(1);
  });

  it("persists every submitted field, correctly mapped", async () => {
    testApp = await buildTestApp();
    const response = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { ...withEmailBody, ...notSpamTiming() },
    });
    const { id } = response.json().data;

    const row = (await testApp.app.db
      .select()
      .from(feedbackSubmissions)
      .where(eq(feedbackSubmissions.id, id))
      .limit(1))[0];
    expect(row).toMatchObject({
      name: "Anna",
      email: "anna@example.at",
      expedition: "Matterhorn",
      rating: "Excellent",
      positives: "Everything.",
      improvements: "Nothing.",
      recommend: "Yes, definitely",
      testimonialConsent: true,
      published: false,
    });
  });
});

describe("POST /api/v1/feedback — validation", () => {
  it("rejects a present but malformed email with a 422 keyed by wire name", async () => {
    testApp = await buildTestApp();
    const response = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { email: "not-an-email", ...notSpamTiming() },
    });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.fieldErrors).toHaveProperty("email");
    expect(await countRows(testApp.app)).toBe(0);
  });

  it("rejects a rating outside the closed enum", async () => {
    testApp = await buildTestApp();
    const response = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { ...withEmailBody, rating: "Amazing", ...notSpamTiming() },
    });
    expect(response.statusCode).toBe(422);
    expect(response.json().error.fieldErrors).toHaveProperty("rating");
  });
});

describe("POST /api/v1/feedback — email, with and without an address", () => {
  it("sends both the guide notification and a user confirmation when an email is given", async () => {
    testApp = await buildTestApp();
    await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { ...withEmailBody, ...notSpamTiming() },
    });

    expect(testApp.email.sent).toHaveLength(2);
    expect(testApp.email.sent.some((m) => m.to === "anna@example.at")).toBe(true);
    expect(testApp.email.sent.some((m) => m.to === "guide@example.at")).toBe(true);
  });

  it("works without an autoresponder when no email was submitted", async () => {
    testApp = await buildTestApp();
    const response = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { rating: "Good", ...notSpamTiming() },
    });

    expect(response.statusCode).toBe(201);
    expect(testApp.email.sent).toHaveLength(1);
    expect(testApp.email.sent[0]?.to).toBe("guide@example.at");

    const { id } = response.json().data;
    const row = (await testApp.app.db
      .select()
      .from(feedbackSubmissions)
      .where(eq(feedbackSubmissions.id, id))
      .limit(1))[0];
    expect(row?.autoresponseSentAt).toBeNull();
    expect(row?.notificationSentAt).toBeTruthy();
    expect(row?.emailError).toBeNull();
  });

  it("still returns 201 when the guide notification fails, with no email to fall back on", async () => {
    testApp = await buildTestApp();
    testApp.email.failFor.set("guide@example.at", "guide inbox full");

    const response = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { rating: "Good", ...notSpamTiming() },
    });

    expect(response.statusCode).toBe(201);
    const { id } = response.json().data;
    const row = (await testApp.app.db
      .select()
      .from(feedbackSubmissions)
      .where(eq(feedbackSubmissions.id, id))
      .limit(1))[0];
    expect(row?.emailError).toContain("guide inbox full");
  });
});

describe("POST /api/v1/feedback — spam handling", () => {
  it("drops a honeypot-filled submission without persisting or emailing it", async () => {
    testApp = await buildTestApp();
    const response = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { ...withEmailBody, website: "spam", ...notSpamTiming() },
    });

    expect(response.statusCode).toBe(201);
    expect(await countRows(testApp.app)).toBe(0);
    expect(testApp.email.sent).toHaveLength(0);
  });
});

describe("POST /api/v1/feedback — rate limiting", () => {
  it("enforces FORM_RATE_LIMIT independently of the registration endpoint", async () => {
    testApp = await buildTestApp();
    const max = FORM_RATE_LIMIT.max as number;

    for (let i = 0; i < max; i++) {
      const response = await testApp.app.inject({
        method: "POST",
        url: URL,
        payload: { rating: "Good", ...notSpamTiming() },
      });
      expect(response.statusCode).toBe(201);
    }

    const limited = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { rating: "Good", ...notSpamTiming() },
    });
    expect(limited.statusCode).toBe(429);
  });
});
