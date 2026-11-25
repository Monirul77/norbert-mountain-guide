/*
 * Assembles a complete, immutable waiver record from a validated submission:
 * encrypt -> hash -> render PDF -> single INSERT. Nothing here touches HTTP —
 * `waiver.routes.ts` is the only caller — so this is exercised directly by
 * tests without going through Fastify at all.
 *
 * Order matters and is deliberate (see each step's comment): the hash and the
 * PDF both have to exist BEFORE the row is written, because the row is
 * immutable from the moment it's inserted (drizzle/0001_waiver_append_only.sql)
 * — there is no later UPDATE that could attach them.
 */
import { createHash } from "node:crypto";
import { eq } from "drizzle-orm";

import type { Env } from "../../config/env.js";
import { insertedRow, type Database_ } from "../../db/client.js";
import { waivers, type NewWaiver } from "../../db/schema.js";
import { decryptMedicalText, encryptMedicalText, loadMedicalEncryptionKey } from "../../lib/crypto.js";
import { recordAuditLogEntry } from "../../lib/auditLog.js";
import type { WaiverDomain } from "./waiver.schema.js";
import { computeRecordHash, type CanonicalWaiverFields } from "./waiver.record.js";
import { buildWaiverPdf, type WaiverPdfData } from "./waiver.pdf.js";

export interface WaiverSubmissionContext {
  id: string;
  submissionIp: string;
  userAgent: string;
}

export interface WaiverRecord {
  row: typeof waivers.$inferSelect;
  pdfBytes: Buffer;
}

function addYearsToIsoDate(isoDateTime: string, years: number): string {
  const date = new Date(isoDateTime);
  date.setUTCFullYear(date.getUTCFullYear() + years);
  return date.toISOString().slice(0, 10);
}

/** Today's date (UTC) as YYYY-MM-DD — the fallback when the signer left the optional `date` field blank. */
function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Builds and inserts the complete waiver record. Does not send any email —
 * see `waiver.routes.ts`, which calls this first and emails second, exactly
 * like the other three form routes.
 */
export async function createWaiverRecord(
  db: Database_,
  domain: WaiverDomain,
  context: WaiverSubmissionContext,
  env: Pick<Env, "MEDICAL_ENCRYPTION_KEY" | "MEDICAL_ENCRYPTION_KEY_ID" | "WAIVER_DOCUMENT_VERSION" | "WAIVER_RETENTION_YEARS">,
): Promise<WaiverRecord> {
  const signedAt = new Date().toISOString();
  const signedOn = domain.signedOn ?? todayIsoDate();
  const dateOfBirth = domain.dateOfBirth ?? null;

  // Step 1: encrypt. AAD = this waiver's own id, so the ciphertext can never
  // be replayed onto a different row — see src/lib/crypto.ts.
  const medicalPresent = Boolean(domain.medical && domain.medical.trim().length > 0);
  let medicalCiphertext: Buffer | null = null;
  let medicalIv: Buffer | null = null;
  let medicalTag: Buffer | null = null;
  let medicalKeyId: string | null = null;

  if (medicalPresent) {
    const key = loadMedicalEncryptionKey(env);
    const encrypted = encryptMedicalText(domain.medical as string, context.id, key, env.MEDICAL_ENCRYPTION_KEY_ID);
    medicalCiphertext = encrypted.ciphertext;
    medicalIv = encrypted.iv;
    medicalTag = encrypted.tag;
    medicalKeyId = encrypted.keyId;
  }

  // Step 2: the canonical hash, over the legally material fields only — see
  // waiver.record.ts for exactly which fields and why medical content is
  // deliberately excluded from the hashed subject.
  const canonicalFields: CanonicalWaiverFields = {
    participantName: domain.participantName,
    dateOfBirth,
    emergencyContactName: domain.emergencyContactName,
    emergencyContactPhone: domain.emergencyContactPhone,
    medicalPresent,
    acknowledgements: domain.acknowledgements,
    acknowledgementTexts: domain.acknowledgementTexts,
    signatureTyped: domain.signatureTyped,
    signedOn,
    signedAt,
    submissionIp: context.submissionIp,
    userAgent: context.userAgent,
    documentVersion: env.WAIVER_DOCUMENT_VERSION,
  };
  const recordHash = computeRecordHash(canonicalFields);
  const retentionUntil = addYearsToIsoDate(signedAt, env.WAIVER_RETENTION_YEARS);

  // Step 3: render the PDF. It prints the hash computed above, so it must
  // come after step 2 and before the insert.
  const pdfData: WaiverPdfData = {
    participantName: domain.participantName,
    dateOfBirth,
    emergencyContactName: domain.emergencyContactName,
    emergencyContactPhone: domain.emergencyContactPhone,
    medicalPresent,
    acknowledgementTexts: domain.acknowledgementTexts,
    acknowledgements: domain.acknowledgements,
    signatureTyped: domain.signatureTyped,
    signedOn,
    signedAt,
    submissionIp: context.submissionIp,
    documentVersion: env.WAIVER_DOCUMENT_VERSION,
    recordHash,
    retentionUntil,
  };
  const pdfBytes = await buildWaiverPdf(pdfData);
  const pdfSha256 = createHash("sha256").update(pdfBytes).digest("hex");

  // Step 4: a single INSERT with everything — the row is immutable from here on.
  const values: NewWaiver = {
    id: context.id,
    createdAt: signedAt,
    submissionIp: context.submissionIp,
    userAgent: context.userAgent,
    participantName: domain.participantName,
    dateOfBirth,
    emergencyContactName: domain.emergencyContactName,
    emergencyContactPhone: domain.emergencyContactPhone,
    medicalCiphertext,
    medicalIv,
    medicalTag,
    medicalKeyId,
    medicalPresent,
    acknowledgements: domain.acknowledgements,
    acknowledgementTexts: domain.acknowledgementTexts,
    signatureTyped: domain.signatureTyped,
    signedOn,
    signedAt,
    documentVersion: env.WAIVER_DOCUMENT_VERSION,
    recordHash,
    pdfSha256,
    pdfBytes,
    retentionUntil,
  };

  const row = insertedRow(await db.insert(waivers).values(values).returning());

  return { row, pdfBytes };
}

/**
 * Decrypts a waiver's medical notes. Exists ONLY for the audited operator CLI
 * (`src/scripts/read-waiver-medical.ts`) — nothing in the HTTP request path
 * (any `*.routes.ts`) may import this. The AAD is the row's own id, matching
 * how it was encrypted.
 */
export function decryptWaiverMedical(
  row: Pick<typeof waivers.$inferSelect, "id" | "medicalCiphertext" | "medicalIv" | "medicalTag">,
  env: Pick<Env, "MEDICAL_ENCRYPTION_KEY">,
): string {
  if (!row.medicalCiphertext || !row.medicalIv || !row.medicalTag) {
    throw new Error(`Waiver ${row.id} has no medical information on file.`);
  }
  const key = loadMedicalEncryptionKey(env);
  return decryptMedicalText(
    { ciphertext: row.medicalCiphertext, iv: row.medicalIv, tag: row.medicalTag },
    row.id,
    key,
  );
}

export type EraseWaiverMedicalResult =
  | { status: "not_found" }
  | { status: "already_clean"; participantName: string }
  | { status: "erased"; participantName: string };

/**
 * Crypto-shreds a single waiver's medical data: nulls the ciphertext/iv/tag/
 * keyId columns and flips `medicalPresent` to false, then writes an
 * `audit_log` entry. Never touches any legally material column — the
 * append-only trigger would reject that regardless.
 *
 * Shared by two callers that both require a human-supplied `actor`/`reason`
 * for the audit trail: the single-waiver `erase-waiver-medical` CLI, and the
 * batch retention job (`src/jobs/retention.ts`), which applies this same
 * mechanism to every waiver past its retention window — see that job's
 * docblock for why automatic erasure requires an explicit `--apply` flag
 * rather than running unattended.
 */
export async function eraseWaiverMedical(
  db: Database_,
  waiverId: string,
  actor: string,
  reason: string,
): Promise<EraseWaiverMedicalResult> {
  const [row] = await db.select().from(waivers).where(eq(waivers.id, waiverId)).limit(1);
  if (!row) return { status: "not_found" };
  if (!row.medicalPresent) return { status: "already_clean", participantName: row.participantName };

  const now = new Date().toISOString();
  await db
    .update(waivers)
    .set({
      medicalCiphertext: null,
      medicalIv: null,
      medicalTag: null,
      medicalKeyId: null,
      medicalPresent: false,
      erasureRequestedAt: now,
      erasedAt: now,
    })
    .where(eq(waivers.id, waiverId));

  await recordAuditLogEntry(db, {
    tableName: "waivers",
    recordId: row.id,
    action: "erase_medical",
    actor,
    reason,
  });

  return { status: "erased", participantName: row.participantName };
}
