import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";

import { waivers } from "../../src/db/schema.js";
import { WAIVER_RATE_LIMIT } from "../../src/lib/rateLimits.js";
import { buildTestApp, type TestApp } from "../helpers/buildTestApp.js";
import { extractPdfText } from "../helpers/pdfText.js";

const URL = "/api/v1/waivers";
const MEDICAL_SECRET = "severe nut allergy, carries an EpiPen at all times";

const validBody = {
  name: "Anna Berger",
  dob: "1991-04-02",
  "ec-name": "Felix Berger",
  "ec-phone": "+43 660 1234567",
  medical: MEDICAL_SECRET,
  "ack-0": true,
  "ack-1": true,
  "ack-2": true,
  "ack-3": true,
  "ack-4": true,
  signature: "Anna Berger",
  date: "2026-10-09",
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
  return (await app.db.select().from(waivers)).length;
}

describe("POST /api/v1/waivers — persistence", () => {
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
  });

  it("persists a complete, encrypted record", async () => {
    testApp = await buildTestApp();
    const response = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { ...validBody, ...notSpamTiming() },
    });
    const { id } = response.json().data;

    const row = (await testApp.app.db.select().from(waivers).where(eq(waivers.id, id)).limit(1))[0];
    expect(row).toBeDefined();
    expect(row?.participantName).toBe("Anna Berger");
    expect(row?.emergencyContactName).toBe("Felix Berger");
    expect(row?.acknowledgements).toEqual([true, true, true, true, true]);
    expect(row?.signatureTyped).toBe("Anna Berger");
    expect(row?.medicalPresent).toBe(true);
    expect(row?.pdfBytes?.subarray(0, 5).toString("ascii")).toBe("%PDF-");
    expect(row?.recordHash).toMatch(/^[0-9a-f]{64}$/);
    expect(row?.retentionUntil).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("never stores the medical text in plaintext anywhere in the row", async () => {
    testApp = await buildTestApp();
    const response = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { ...validBody, ...notSpamTiming() },
    });
    const { id } = response.json().data;

    const row = (await testApp.app.db.select().from(waivers).where(eq(waivers.id, id)).limit(1))[0];
    const serialized = JSON.stringify(row, (_key, value) =>
      Buffer.isBuffer(value) ? value.toString("base64") : value,
    );
    // A base64 round-trip of the ciphertext would not contain the plaintext
    // substring either, but this also guards against any stray plaintext
    // column accidentally holding it.
    expect(serialized).not.toContain(MEDICAL_SECRET);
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

    const row = (await testApp.app.db.select().from(waivers).where(eq(waivers.id, id)).limit(1))[0];
    expect(row?.userAgent).toBe("vitest-agent/1.0");
    expect(row?.submissionIp).toBeTruthy();
  });

  it("defaults signedOn to today when the date field is left blank", async () => {
    testApp = await buildTestApp();
    const { date: _date, ...withoutDate } = validBody;
    const response = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { ...withoutDate, ...notSpamTiming() },
    });
    const { id } = response.json().data;

    const row = (await testApp.app.db.select().from(waivers).where(eq(waivers.id, id)).limit(1))[0];
    expect(row?.signedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("POST /api/v1/waivers — shape validation", () => {
  it("returns 422 with fieldErrors keyed by wire name for a missing required field", async () => {
    testApp = await buildTestApp();
    const response = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { "ec-phone": "+43" },
    });

    expect(response.statusCode).toBe(422);
    const fieldErrors = response.json().error.fieldErrors;
    expect(fieldErrors).toHaveProperty("name");
    expect(fieldErrors).toHaveProperty("ec-name");
    expect(fieldErrors).toHaveProperty("signature");
    expect(await countRows(testApp.app)).toBe(0);
  });

  it("rejects a malformed date of birth", async () => {
    testApp = await buildTestApp();
    const response = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { ...validBody, dob: "02/04/1991", ...notSpamTiming() },
    });
    expect(response.statusCode).toBe(422);
    expect(response.json().error.fieldErrors).toHaveProperty("dob");
  });
});

describe("POST /api/v1/waivers — business rules", () => {
  it("requires every acknowledgement to be ticked, reporting each missing one by wire name", async () => {
    testApp = await buildTestApp();
    const response = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { ...validBody, "ack-1": false, "ack-3": false, ...notSpamTiming() },
    });

    expect(response.statusCode).toBe(422);
    const fieldErrors = response.json().error.fieldErrors;
    expect(Object.keys(fieldErrors).sort()).toEqual(["ack-1", "ack-3"]);
    expect(await countRows(testApp.app)).toBe(0);
  });

  it("requires the typed signature to match the participant's name", async () => {
    testApp = await buildTestApp();
    const response = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { ...validBody, signature: "Someone Else", ...notSpamTiming() },
    });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.fieldErrors).toHaveProperty("signature");
    expect(await countRows(testApp.app)).toBe(0);
  });

  it("does not persist anything or attempt encryption when business rules fail", async () => {
    testApp = await buildTestApp();
    await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { ...validBody, "ack-0": false, ...notSpamTiming() },
    });
    expect(await countRows(testApp.app)).toBe(0);
    expect(testApp.email.sent).toHaveLength(0);
  });
});

describe("POST /api/v1/waivers — spam handling", () => {
  it("drops a honeypot-filled submission without persisting, encrypting or emailing it", async () => {
    testApp = await buildTestApp();
    const response = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { ...validBody, website: "spam", ...notSpamTiming() },
    });

    expect(response.statusCode).toBe(201);
    expect(await countRows(testApp.app)).toBe(0);
    expect(testApp.email.sent).toHaveLength(0);
  });

  it("drops a too-fast submission the same way", async () => {
    testApp = await buildTestApp();
    const response = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { ...validBody, _t: String(Date.now() - 100) },
    });

    expect(response.statusCode).toBe(201);
    expect(await countRows(testApp.app)).toBe(0);
  });
});

describe("POST /api/v1/waivers — email", () => {
  it("sends only the guide notification — there is no signer address to confirm to", async () => {
    testApp = await buildTestApp();
    await testApp.app.inject({ method: "POST", url: URL, payload: { ...validBody, ...notSpamTiming() } });

    expect(testApp.email.sent).toHaveLength(1);
    expect(testApp.email.sent[0]?.to).toBe("guide@example.at");
  });

  it("never includes the medical text in the guide notification", async () => {
    testApp = await buildTestApp();
    await testApp.app.inject({ method: "POST", url: URL, payload: { ...validBody, ...notSpamTiming() } });

    const [guideMessage] = testApp.email.sent;
    expect(guideMessage?.text).not.toContain(MEDICAL_SECRET);
    expect(guideMessage?.html).not.toContain(MEDICAL_SECRET);
    expect(guideMessage?.subject).not.toContain(MEDICAL_SECRET);
  });

  it("still returns 201 and persists the waiver when the guide notification fails to send", async () => {
    testApp = await buildTestApp();
    testApp.email.failFor.set("guide@example.at", "SMTP connection refused");

    const response = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { ...validBody, ...notSpamTiming() },
    });

    expect(response.statusCode).toBe(201);
    const { id } = response.json().data;
    const row = (await testApp.app.db.select().from(waivers).where(eq(waivers.id, id)).limit(1))[0];
    expect(row).toBeDefined();
    expect(row?.notificationSentAt).toBeNull();
    expect(row?.emailError).toContain("SMTP connection refused");
  });
});

describe("POST /api/v1/waivers — rate limiting", () => {
  it("allows up to WAIVER_RATE_LIMIT.max submissions then 429s the next one", async () => {
    testApp = await buildTestApp();
    const max = WAIVER_RATE_LIMIT.max as number;
    expect(max).toBe(3);

    for (let i = 0; i < max; i++) {
      const response = await testApp.app.inject({
        method: "POST",
        url: URL,
        payload: { ...validBody, ...notSpamTiming() },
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

describe("POST /api/v1/waivers — immutability holds for rows created through the route", () => {
  it("refuses a direct UPDATE of a legally material field afterwards", async () => {
    testApp = await buildTestApp();
    const response = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { ...validBody, ...notSpamTiming() },
    });
    const { id } = response.json().data;

    await expect(
      testApp!.database.pool.query("update waivers set participant_name = $1 where id = $2", [
        "Tampered",
        id,
      ]),
    ).rejects.toThrow(/immutable/);
  });

  it("refuses a DELETE", async () => {
    testApp = await buildTestApp();
    const response = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { ...validBody, ...notSpamTiming() },
    });
    const { id } = response.json().data;

    await expect(
      testApp!.database.pool.query("delete from waivers where id = $1", [id]),
    ).rejects.toThrow(/append-only/);
  });
});

describe("POST /api/v1/waivers — PDF is retrievable and consistent", () => {
  it("stores a PDF whose printed record hash matches the row's own recordHash", async () => {
    testApp = await buildTestApp();
    const response = await testApp.app.inject({
      method: "POST",
      url: URL,
      payload: { ...validBody, ...notSpamTiming() },
    });
    const { id } = response.json().data;

    const row = (await testApp.app.db.select().from(waivers).where(eq(waivers.id, id)).limit(1))[0];
    const text = await extractPdfText(row!.pdfBytes as Buffer);
    expect(text).toContain(row!.recordHash);
    expect(text).not.toContain(MEDICAL_SECRET);
  });
});
