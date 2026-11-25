import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { auditLog, waivers } from "../../src/db/schema.js";
import { createTestDatabase, type TestDatabase } from "../helpers/testDatabase.js";
import { applyRetentionErasure, findRetentionCandidates } from "../../src/jobs/retention.js";

const TODAY = "2026-10-09";
const PAST = "2026-01-01";
const FUTURE = "2030-01-01";

let database: TestDatabase;
/** Shorthand so the assertions below read exactly as they did under SQLite. */
let handle: TestDatabase["handle"];

beforeEach(async () => {
  database = await createTestDatabase();
  handle = database.handle;
});

afterEach(async () => {
  await database.close();
});

/** A minimal, insertable waiver row — every NOT NULL column plus the overrides under test. */
function waiverRow(overrides: Record<string, unknown> = {}) {
  return {
    id: randomUUID(),
    submissionIp: "203.0.113.9",
    userAgent: "vitest",
    participantName: "Anna Berger",
    emergencyContactName: "Felix Berger",
    emergencyContactPhone: "+43 660 1234567",
    acknowledgements: [true, true, true, true, true],
    acknowledgementTexts: ["a", "b", "c", "d"],
    signatureTyped: "Anna Berger",
    signedOn: "2024-01-01",
    documentVersion: "waiver-2026-01",
    recordHash: "sha256:abc",
    pdfSha256: "sha256:def",
    retentionUntil: PAST,
    ...overrides,
  };
}

async function insertRow(overrides: Record<string, unknown> = {}): Promise<string> {
  const row = waiverRow(overrides);
  await handle.db.insert(waivers).values(row);
  return row.id;
}

/** A row with medical data still on file, as `createWaiverRecord` would leave it. */
function withMedical(overrides: Record<string, unknown> = {}) {
  return {
    medicalPresent: true,
    medicalCiphertext: Buffer.from("ciphertext"),
    medicalIv: Buffer.from("0123456789ab"),
    medicalTag: Buffer.from("0123456789abcdef"),
    medicalKeyId: "v1",
    ...overrides,
  };
}

describe("findRetentionCandidates", () => {
  it("finds a waiver past retention that still has medical data", async () => {
    const id = await insertRow(withMedical({ retentionUntil: PAST }));

    const candidates = await findRetentionCandidates(handle.db, TODAY);

    expect(candidates.map((c) => c.id)).toEqual([id]);
    expect(candidates[0]?.participantName).toBe("Anna Berger");
  });

  it("includes a waiver whose retention date is exactly today", async () => {
    const id = await insertRow(withMedical({ retentionUntil: TODAY }));
    expect((await findRetentionCandidates(handle.db, TODAY)).map((c) => c.id)).toEqual([id]);
  });

  it("excludes a waiver whose retention date is still in the future", async () => {
    await insertRow(withMedical({ retentionUntil: FUTURE }));
    expect(await findRetentionCandidates(handle.db, TODAY)).toEqual([]);
  });

  it("excludes a waiver with no medical data at all", async () => {
    await insertRow({ retentionUntil: PAST, medicalPresent: false });
    expect(await findRetentionCandidates(handle.db, TODAY)).toEqual([]);
  });

  it("excludes a waiver whose medical data was already erased", async () => {
    await insertRow({ retentionUntil: PAST, medicalPresent: false, erasedAt: "2026-02-01T00:00:00.000Z" });
    expect(await findRetentionCandidates(handle.db, TODAY)).toEqual([]);
  });

  it("only returns past-retention rows among a mix of candidates", async () => {
    const due = await insertRow(withMedical({ retentionUntil: PAST }));
    await insertRow(withMedical({ retentionUntil: FUTURE }));
    await insertRow({ retentionUntil: PAST, medicalPresent: false });

    expect((await findRetentionCandidates(handle.db, TODAY)).map((c) => c.id)).toEqual([due]);
  });
});

describe("applyRetentionErasure", () => {
  it("erases medical data on every candidate and writes one audit_log entry per row", async () => {
    const idA = await insertRow(withMedical({ retentionUntil: PAST, participantName: "Anna Berger" }));
    const idB = await insertRow(withMedical({ retentionUntil: PAST, participantName: "Felix Gruber" }));
    const candidates = await findRetentionCandidates(handle.db, TODAY);

    const erased = await applyRetentionErasure(handle.db, candidates, "Ops", "scheduled retention pass");

    expect(erased).toBe(2);
    expect([idA, idB]).toHaveLength(2);
    const rows = await handle.db.select().from(waivers);
    for (const row of rows) {
      expect(row.medicalPresent).toBe(false);
      expect(row.medicalCiphertext).toBeNull();
      expect(row.erasedAt).toBeTruthy();
    }

    const auditRows = await handle.db.select().from(auditLog);
    expect(auditRows).toHaveLength(2);
    expect(auditRows.every((r) => r.action === "erase_medical" && r.actor === "Ops")).toBe(true);
    expect(auditRows.map((r) => r.recordId).sort()).toEqual([idA, idB].sort());
  });

  it("never touches a legally material field on an erased row", async () => {
    const id = await insertRow(withMedical({ retentionUntil: PAST, participantName: "Anna Berger" }));
    const candidates = await findRetentionCandidates(handle.db, TODAY);

    await applyRetentionErasure(handle.db, candidates, "Ops", "scheduled retention pass");

    const [persisted] = (await handle.db.select().from(waivers)).filter((r) => r.id === id);
    expect(persisted?.participantName).toBe("Anna Berger");
    expect(persisted?.signatureTyped).toBe("Anna Berger");
    expect(persisted?.recordHash).toBe("sha256:abc");
  });

  it("leaves a candidate untouched if it was erased by something else in between (idempotent re-run)", async () => {
    const id = await insertRow(withMedical({ retentionUntil: PAST }));
    const candidates = await findRetentionCandidates(handle.db, TODAY);

    // First pass erases it for real.
    expect(await applyRetentionErasure(handle.db, candidates, "Ops", "first pass")).toBe(1);
    // A stale candidate list re-applied afterwards finds it already clean and erases nothing further.
    expect(await applyRetentionErasure(handle.db, candidates, "Ops", "second pass")).toBe(0);

    const auditRows = (await handle.db.select().from(auditLog)).filter((r) => r.recordId === id);
    expect(auditRows).toHaveLength(1);
  });

  it("does nothing when there are no candidates", async () => {
    expect(await applyRetentionErasure(handle.db, [], "Ops", "no-op")).toBe(0);
  });
});
