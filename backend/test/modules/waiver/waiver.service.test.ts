import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { parseEnv } from "../../../src/config/env.js";
import { auditLog, waivers } from "../../../src/db/schema.js";
import { createTestDatabase, TEST_DATABASE_URL, type TestDatabase } from "../../helpers/testDatabase.js";
import {
  createWaiverRecord,
  decryptWaiverMedical,
  eraseWaiverMedical,
} from "../../../src/modules/waiver/waiver.service.js";
import type { WaiverDomain } from "../../../src/modules/waiver/waiver.schema.js";
import { extractPdfText } from "../../helpers/pdfText.js";

const TEST_KEY = Buffer.alloc(32, 9).toString("base64");

const env = parseEnv({
  NODE_ENV: "test",
  LOG_LEVEL: "silent",
  DATABASE_URL: TEST_DATABASE_URL,
  MEDICAL_ENCRYPTION_KEY: TEST_KEY,
});

const baseDomain: WaiverDomain = {
  participantName: "Anna Berger",
  dateOfBirth: "1991-04-02",
  emergencyContactName: "Felix Berger",
  emergencyContactPhone: "+43 660 1234567",
  medical: "Severe nut allergy, carries an EpiPen.",
  acknowledgements: [true, true, true, true, true],
  acknowledgementTexts: ["a", "b", "c", "d"],
  signatureTyped: "Anna Berger",
  signedOn: "2026-10-09",
};

const context = { id: "", submissionIp: "203.0.113.9", userAgent: "vitest" };

let database: TestDatabase;
let handle: TestDatabase["handle"];

beforeEach(async () => {
  database = await createTestDatabase();
  handle = database.handle;
});

afterEach(async () => {
  await database.close();
});

function freshContext() {
  return { ...context, id: crypto.randomUUID() };
}

describe("createWaiverRecord — persistence", () => {
  it("inserts a complete row with the medical field encrypted, not in plaintext", async () => {
    const ctx = freshContext();
    const { row } = await createWaiverRecord(handle.db, baseDomain, ctx, env);

    expect(row.id).toBe(ctx.id);
    expect(row.participantName).toBe("Anna Berger");
    expect(row.medicalPresent).toBe(true);
    expect(Buffer.isBuffer(row.medicalCiphertext)).toBe(true);
    expect(row.medicalCiphertext?.toString("utf8")).not.toContain("EpiPen");
    expect(row.medicalKeyId).toBe(env.MEDICAL_ENCRYPTION_KEY_ID);
  });

  it("leaves medicalCiphertext null when no medical information was declared", async () => {
    const ctx = freshContext();
    const { row } = await createWaiverRecord(handle.db, { ...baseDomain, medical: undefined }, ctx, env);

    expect(row.medicalPresent).toBe(false);
    expect(row.medicalCiphertext).toBeNull();
    expect(row.medicalIv).toBeNull();
    expect(row.medicalTag).toBeNull();
  });

  it("defaults signedOn to today when the signer left the optional date blank", async () => {
    const ctx = freshContext();
    const { row } = await createWaiverRecord(handle.db, { ...baseDomain, signedOn: undefined }, ctx, env);

    expect(row.signedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("stores a retentionUntil date in the future, offset by WAIVER_RETENTION_YEARS", async () => {
    const ctx = freshContext();
    const { row } = await createWaiverRecord(handle.db, baseDomain, ctx, env);

    const signedYear = new Date(row.signedAt).getUTCFullYear();
    const retentionYear = new Date(row.retentionUntil).getUTCFullYear();
    expect(retentionYear - signedYear).toBe(env.WAIVER_RETENTION_YEARS);
  });

  it("stamps the configured document version", async () => {
    const ctx = freshContext();
    const { row } = await createWaiverRecord(handle.db, baseDomain, ctx, env);
    expect(row.documentVersion).toBe(env.WAIVER_DOCUMENT_VERSION);
  });
});

describe("createWaiverRecord — record hash and PDF", () => {
  it("produces a PDF whose sha256 matches the stored pdfSha256", async () => {
    const { createHash } = await import("node:crypto");
    const ctx = freshContext();
    const { row, pdfBytes } = await createWaiverRecord(handle.db, baseDomain, ctx, env);

    expect(createHash("sha256").update(pdfBytes).digest("hex")).toBe(row.pdfSha256);
    expect(row.pdfBytes?.equals(pdfBytes)).toBe(true);
  });

  it("prints the stored record hash inside the PDF itself", async () => {
    const ctx = freshContext();
    const { row, pdfBytes } = await createWaiverRecord(handle.db, baseDomain, ctx, env);

    const text = await extractPdfText(pdfBytes);
    expect(text).toContain(row.recordHash);
  });

  it("never prints the medical text inside the PDF", async () => {
    const ctx = freshContext();
    const { pdfBytes } = await createWaiverRecord(handle.db, baseDomain, ctx, env);

    const text = await extractPdfText(pdfBytes);
    expect(text).not.toContain("EpiPen");
    expect(text).toContain("Medical information declared: Yes");
  });

  it("produces a different hash for two otherwise-identical submissions from different participants", async () => {
    const ctxA = freshContext();
    const ctxB = freshContext();
    const { row: rowA } = await createWaiverRecord(handle.db, baseDomain, ctxA, env);
    const { row: rowB } = await createWaiverRecord(
      handle.db,
      { ...baseDomain, participantName: "Someone Else", signatureTyped: "Someone Else" },
      ctxB,
      env,
    );
    expect(rowA.recordHash).not.toBe(rowB.recordHash);
  });
});

describe("createWaiverRecord — missing or malformed key", () => {
  it("throws rather than inserting a half-encrypted row when the key is missing", async () => {
    const badEnv = { ...env, MEDICAL_ENCRYPTION_KEY: undefined };
    const ctx = freshContext();

    await expect(createWaiverRecord(handle.db, baseDomain, ctx, badEnv)).rejects.toThrow(/not configured/i);

    const rows = await handle.db.select().from(waivers);
    expect(rows).toHaveLength(0);
  });
});

describe("decryptWaiverMedical", () => {
  it("round-trips the encrypted medical text back to plaintext", async () => {
    const ctx = freshContext();
    const { row } = await createWaiverRecord(handle.db, baseDomain, ctx, env);

    expect(decryptWaiverMedical(row, env)).toBe(baseDomain.medical);
  });

  it("throws when the row has no medical information on file", async () => {
    const ctx = freshContext();
    const { row } = await createWaiverRecord(handle.db, { ...baseDomain, medical: undefined }, ctx, env);

    expect(() => decryptWaiverMedical(row, env)).toThrow(/no medical information/i);
  });

  it("throws when decrypting with the wrong key", async () => {
    const ctx = freshContext();
    const { row } = await createWaiverRecord(handle.db, baseDomain, ctx, env);

    const wrongKeyEnv = { ...env, MEDICAL_ENCRYPTION_KEY: Buffer.alloc(32, 3).toString("base64") };
    expect(() => decryptWaiverMedical(row, wrongKeyEnv)).toThrow();
  });
});

describe("eraseWaiverMedical", () => {
  it("nulls the medical columns, flips medicalPresent, and stamps erasure timestamps", async () => {
    const ctx = freshContext();
    const { row } = await createWaiverRecord(handle.db, baseDomain, ctx, env);
    expect(row.medicalPresent).toBe(true);

    const result = await eraseWaiverMedical(handle.db, row.id, "Jane Doe", "GDPR erasure request #45");

    expect(result).toEqual({ status: "erased", participantName: "Anna Berger" });
    const [persisted] = (await handle.db.select().from(waivers)).filter((r) => r.id === row.id);
    expect(persisted?.medicalPresent).toBe(false);
    expect(persisted?.medicalCiphertext).toBeNull();
    expect(persisted?.medicalIv).toBeNull();
    expect(persisted?.medicalTag).toBeNull();
    expect(persisted?.medicalKeyId).toBeNull();
    expect(persisted?.erasedAt).toBeTruthy();
    expect(persisted?.erasureRequestedAt).toBeTruthy();
  });

  it("leaves every legally material column untouched", async () => {
    const ctx = freshContext();
    const { row } = await createWaiverRecord(handle.db, baseDomain, ctx, env);

    await eraseWaiverMedical(handle.db, row.id, "Jane Doe", "GDPR erasure request #45");

    const [persisted] = (await handle.db.select().from(waivers)).filter((r) => r.id === row.id);
    expect(persisted?.participantName).toBe(row.participantName);
    expect(persisted?.signatureTyped).toBe(row.signatureTyped);
    expect(persisted?.recordHash).toBe(row.recordHash);
    expect(persisted?.pdfSha256).toBe(row.pdfSha256);
  });

  it("writes exactly one audit_log entry for the erasure", async () => {
    const ctx = freshContext();
    const { row } = await createWaiverRecord(handle.db, baseDomain, ctx, env);

    await eraseWaiverMedical(handle.db, row.id, "Jane Doe", "GDPR erasure request #45");

    const entries = (await handle.db.select().from(auditLog)).filter((e) => e.recordId === row.id);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      action: "erase_medical",
      actor: "Jane Doe",
      reason: "GDPR erasure request #45",
    });
  });

  it("reports already_clean without writing an audit entry when there is no medical data", async () => {
    const ctx = freshContext();
    const { row } = await createWaiverRecord(handle.db, { ...baseDomain, medical: undefined }, ctx, env);

    const result = await eraseWaiverMedical(handle.db, row.id, "Jane Doe", "routine check");

    expect(result).toEqual({ status: "already_clean", participantName: "Anna Berger" });
    const entries = (await handle.db.select().from(auditLog)).filter((e) => e.recordId === row.id);
    expect(entries).toHaveLength(0);
  });

  it("reports not_found for an unknown waiver id", async () => {
    const result = await eraseWaiverMedical(
      handle.db,
      "00000000-0000-0000-0000-000000000000",
      "Jane Doe",
      "typo",
    );
    expect(result).toEqual({ status: "not_found" });
  });

  it("is idempotent — erasing an already-erased waiver again reports already_clean", async () => {
    const ctx = freshContext();
    const { row } = await createWaiverRecord(handle.db, baseDomain, ctx, env);

    expect((await eraseWaiverMedical(handle.db, row.id, "Jane Doe", "first")).status).toBe("erased");
    expect((await eraseWaiverMedical(handle.db, row.id, "Jane Doe", "second")).status).toBe(
      "already_clean",
    );

    const entries = (await handle.db.select().from(auditLog)).filter((e) => e.recordId === row.id);
    expect(entries).toHaveLength(1);
  });
});
