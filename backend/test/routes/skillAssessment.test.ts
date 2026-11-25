import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";

import { skillAssessments } from "../../src/db/schema.js";
import { FORM_RATE_LIMIT } from "../../src/lib/rateLimits.js";
import { buildTestApp, type TestApp } from "../helpers/buildTestApp.js";

const URL = "/api/v1/skill-assessments";

const validBody = {
  name: "Anna Berger",
  email: "anna@example.at",
  ability: "Intermediate",
  years: "3–5 years",
  avalanche: "AST 1 / equivalent",
  elevation: "1000–1500 m",
  fitness: "Good",
  "skill-0": true,
  "skill-1": false,
  "skill-2": true,
  "skill-3": false,
  "skill-4": true,
  notes: "Recently did the Tour du Mont Blanc.",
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
  return (await app.db.select().from(skillAssessments)).length;
}

describe("POST /api/v1/skill-assessments — persistence", () => {
  it("returns 201 and persists the mapped fields, including the skill checkboxes in order", async () => {
    testApp = await buildTestApp();
    const response = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { ...validBody, ...notSpamTiming() },
    });

    expect(response.statusCode).toBe(201);
    const { id } = response.json().data;

    const row = (await testApp.app.db
      .select()
      .from(skillAssessments)
      .where(eq(skillAssessments.id, id))
      .limit(1))[0];
    expect(row).toMatchObject({
      name: "Anna Berger",
      email: "anna@example.at",
      ability: "Intermediate",
      yearsExperience: "3–5 years",
      avalancheTraining: "AST 1 / equivalent",
      maxElevation: "1000–1500 m",
      fitness: "Good",
      notes: "Recently did the Tour du Mont Blanc.",
    });
    expect(row?.skills).toEqual([true, false, true, false, true]);
    expect(row?.skillsLabels).toHaveLength(5);
  });

  it("defaults every skill checkbox to false when none were ticked", async () => {
    testApp = await buildTestApp();
    const response = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { name: "Anna", email: "anna@example.at", ...notSpamTiming() },
    });
    const { id } = response.json().data;

    const row = (await testApp.app.db
      .select()
      .from(skillAssessments)
      .where(eq(skillAssessments.id, id))
      .limit(1))[0];
    expect(row?.skills).toEqual([false, false, false, false, false]);
  });
});

describe("POST /api/v1/skill-assessments — validation", () => {
  it("rejects a missing name or email with fieldErrors keyed by wire name", async () => {
    testApp = await buildTestApp();
    const response = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { ...notSpamTiming() },
    });

    expect(response.statusCode).toBe(422);
    const fieldErrors = response.json().error.fieldErrors;
    expect(fieldErrors).toHaveProperty("name");
    expect(fieldErrors).toHaveProperty("email");
    expect(await countRows(testApp.app)).toBe(0);
  });

  it("rejects an avalanche-training value outside the closed enum", async () => {
    testApp = await buildTestApp();
    const response = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { ...validBody, avalanche: "AST 3", ...notSpamTiming() },
    });
    expect(response.statusCode).toBe(422);
    expect(response.json().error.fieldErrors).toHaveProperty("avalanche");
  });
});

describe("POST /api/v1/skill-assessments — email", () => {
  it("always sends both the guide notification and the user confirmation", async () => {
    testApp = await buildTestApp();
    await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { ...validBody, ...notSpamTiming() },
    });

    expect(testApp.email.sent).toHaveLength(2);
    const guide = testApp.email.sent.find((m) => m.to === "guide@example.at");
    const user = testApp.email.sent.find((m) => m.to === "anna@example.at");
    expect(guide?.replyTo).toBe("anna@example.at");
    expect(user?.replyTo).toBe("guide@example.at");
  });

  it("still returns 201 and records the failure when the user confirmation fails to send", async () => {
    testApp = await buildTestApp();
    testApp.email.failFor.set("anna@example.at", "mailbox unavailable");

    const response = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { ...validBody, ...notSpamTiming() },
    });

    expect(response.statusCode).toBe(201);
    const { id } = response.json().data;
    const row = (await testApp.app.db
      .select()
      .from(skillAssessments)
      .where(eq(skillAssessments.id, id))
      .limit(1))[0];
    expect(row?.notificationSentAt).toBeTruthy();
    expect(row?.autoresponseSentAt).toBeNull();
    expect(row?.emailError).toContain("mailbox unavailable");
  });
});

describe("POST /api/v1/skill-assessments — spam handling", () => {
  it("drops a too-fast submission without persisting or emailing it", async () => {
    testApp = await buildTestApp();
    const response = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { ...validBody, _t: String(Date.now() - 50) },
    });

    expect(response.statusCode).toBe(201);
    expect(response.json().ok).toBe(true);
    expect(await countRows(testApp.app)).toBe(0);
    expect(testApp.email.sent).toHaveLength(0);
  });
});

describe("POST /api/v1/skill-assessments — rate limiting", () => {
  it("enforces FORM_RATE_LIMIT independently of the other two endpoints", async () => {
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
  });
});
