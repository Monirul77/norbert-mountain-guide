/*
 * The waiver's canonical record hash: a tamper-evidence fingerprint over the
 * legally material fields, computed BEFORE the PDF is rendered (the PDF
 * prints this hash) and BEFORE the row is inserted (the hash itself becomes
 * an immutable column — see drizzle/0001_waiver_append_only.sql).
 *
 * Deliberately excludes the medical text — and even the ciphertext — from
 * the hashed subject. Only `medicalPresent` (a boolean) is included. This
 * keeps the hash's subject consistent with everywhere else in the waiver
 * pipeline: the record's legal meaning (who signed what, when, acknowledging
 * what, witnessed by what IP) never actually depends on the medical content.
 */
import { createHash } from "node:crypto";

export interface CanonicalWaiverFields {
  participantName: string;
  dateOfBirth: string | null;
  emergencyContactName: string;
  emergencyContactPhone: string;
  medicalPresent: boolean;
  acknowledgements: boolean[];
  acknowledgementTexts: string[];
  signatureTyped: string;
  signedOn: string;
  signedAt: string;
  submissionIp: string;
  userAgent: string;
  documentVersion: string;
}

/**
 * A stable JSON serialization of the canonical fields. Object literals in JS
 * preserve the insertion order of their string keys, and every caller in this
 * codebase builds this object the same way (see `waiver.service.ts`), so this
 * is deterministic without needing a general-purpose key-sorting canonicalizer.
 */
export function canonicalWaiverJson(fields: CanonicalWaiverFields): string {
  return JSON.stringify(fields);
}

/** sha256, hex-encoded, over `canonicalWaiverJson(fields)`. */
export function computeRecordHash(fields: CanonicalWaiverFields): string {
  return createHash("sha256").update(canonicalWaiverJson(fields), "utf8").digest("hex");
}
