import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { openDatabase, type DatabaseHandle } from "../../src/db/client.js";
import { runMigrations } from "../../src/db/migrate.js";
import { auditLog, waivers } from "../../src/db/schema.js";
import { applyRetentionErasure, findRetentionCandidates } from "../../src/jobs/retention.js";

const TODAY = "2026-10-09";
const PAST = "2026-01-01";
const FUTURE = "2030-01-01";

let handle: DatabaseHandle;

beforeEach(() => {
  handle = openDatabase(":memory:");
  runMigrations(handle.db);
});

afterEach(() => {
  handle.close();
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

function insertRow(overrides: Record<string, unknown> = {}): string {
  const row = waiverRow(overrides);
  handle.db.insert(waivers).values(row).run();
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
  it("finds a waiver past retention that still has medical data", () => {
    const id = insertRow(withMedical({ retentionUntil: PAST }));

    const candidates = findRetentionCandidates(handle.db, TODAY);

    expect(candidates.map((c) => c.id)).toEqual([id]);
    expect(candidates[0]?.participantName).toBe("Anna Berger");
  });

  it("includes a waiver whose retention date is exactly today", () => {
    const id = insertRow(withMedical({ retentionUntil: TODAY }));
    expect(findRetentionCandidates(handle.db, TODAY).map((c) => c.id)).toEqual([id]);
  });

  it("excludes a waiver whose retention date is still in the future", () => {
    insertRow(withMedical({ retentionUntil: FUTURE }));
    expect(findRetentionCandidates(handle.db, TODAY)).toEqual([]);
  });

  it("excludes a waiver with no medical data at all", () => {
    insertRow({ retentionUntil: PAST, medicalPresent: false });
    expect(findRetentionCandidates(handle.db, TODAY)).toEqual([]);
  });

  it("excludes a waiver whose medical data was already erased", () => {
    insertRow({ retentionUntil: PAST, medicalPresent: false, erasedAt: "2026-02-01T00:00:00.000Z" });
    expect(findRetentionCandidates(handle.db, TODAY)).toEqual([]);
  });

  it("only returns past-retention rows among a mix of candidates", () => {
    const due = insertRow(withMedical({ retentionUntil: PAST }));
    insertRow(withMedical({ retentionUntil: FUTURE }));
    insertRow({ retentionUntil: PAST, medicalPresent: false });

    expect(findRetentionCandidates(handle.db, TODAY).map((c) => c.id)).toEqual([due]);
  });
});

describe("applyRetentionErasure", () => {
  it("erases medical data on every candidate and writes one audit_log entry per row", () => {
    const idA = insertRow(withMedical({ retentionUntil: PAST, participantName: "Anna Berger" }));
    const idB = insertRow(withMedical({ retentionUntil: PAST, participantName: "Felix Gruber" }));
    const candidates = findRetentionCandidates(handle.db, TODAY);

    const erased = applyRetentionErasure(handle.db, candidates, "Ops", "scheduled retention pass");

    expect(erased).toBe(2);
    expect([idA, idB]).toHaveLength(2);
    const rows = handle.db.select().from(waivers).all();
    for (const row of rows) {
      expect(row.medicalPresent).toBe(false);
      expect(row.medicalCiphertext).toBeNull();
      expect(row.erasedAt).toBeTruthy();
    }

    const auditRows = handle.db.select().from(auditLog).all();
    expect(auditRows).toHaveLength(2);
    expect(auditRows.every((r) => r.action === "erase_medical" && r.actor === "Ops")).toBe(true);
    expect(auditRows.map((r) => r.recordId).sort()).toEqual([idA, idB].sort());
  });

  it("never touches a legally material field on an erased row", () => {
    const id = insertRow(withMedical({ retentionUntil: PAST, participantName: "Anna Berger" }));
    const candidates = findRetentionCandidates(handle.db, TODAY);

    applyRetentionErasure(handle.db, candidates, "Ops", "scheduled retention pass");

    const [persisted] = handle.db.select().from(waivers).all().filter((r) => r.id === id);
    expect(persisted?.participantName).toBe("Anna Berger");
    expect(persisted?.signatureTyped).toBe("Anna Berger");
    expect(persisted?.recordHash).toBe("sha256:abc");
  });

  it("leaves a candidate untouched if it was erased by something else in between (idempotent re-run)", () => {
    const id = insertRow(withMedical({ retentionUntil: PAST }));
    const candidates = findRetentionCandidates(handle.db, TODAY);

    // First pass erases it for real.
    expect(applyRetentionErasure(handle.db, candidates, "Ops", "first pass")).toBe(1);
    // A stale candidate list re-applied afterwards finds it already clean and erases nothing further.
    expect(applyRetentionErasure(handle.db, candidates, "Ops", "second pass")).toBe(0);

    const auditRows = handle.db.select().from(auditLog).all().filter((r) => r.recordId === id);
    expect(auditRows).toHaveLength(1);
  });

  it("does nothing when there are no candidates", () => {
    expect(applyRetentionErasure(handle.db, [], "Ops", "no-op")).toBe(0);
  });
});
