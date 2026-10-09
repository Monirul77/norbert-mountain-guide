/*
 * AES-256-GCM encryption for the waiver's medical-notes field.
 *
 * Deliberately NOT auto-generated and NOT cached across calls: the key comes
 * from `MEDICAL_ENCRYPTION_KEY` every time, so there is exactly one place a
 * key ever exists in memory, and a restart with a missing/changed key fails
 * loudly (see `loadMedicalEncryptionKey`) rather than silently re-keying.
 *
 * The AAD (Additional Authenticated Data) is the waiver's own row id. This
 * binds the ciphertext to that specific row: copying an encrypted blob from
 * one waiver row into another fails authentication at decrypt time, because
 * the AAD used to decrypt (the target row's id) won't match the AAD used to
 * encrypt (the source row's id).
 */
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

import type { Env } from "../config/env.js";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH_BYTES = 12;
const KEY_LENGTH_BYTES = 32;

/** The three values GCM needs to decrypt — deliberately excludes `keyId`, which decryption never reads: the key itself is supplied separately, already selected by whatever looked `keyId` up. */
export interface EncryptedPayload {
  ciphertext: Buffer;
  iv: Buffer;
  tag: Buffer;
}

export interface EncryptedField extends EncryptedPayload {
  /** Which configured key encrypted this — see MEDICAL_ENCRYPTION_KEY_ID in src/config/env.ts. */
  keyId: string;
}

/**
 * Decodes and validates `MEDICAL_ENCRYPTION_KEY`. Throws a plain, clear
 * `Error` (not an `AppError`) — a missing or malformed encryption key is a
 * deployment/configuration problem, never something a client request caused,
 * so it should never be shaped like a 4xx API error.
 */
export function loadMedicalEncryptionKey(env: Pick<Env, "MEDICAL_ENCRYPTION_KEY">): Buffer {
  if (!env.MEDICAL_ENCRYPTION_KEY) {
    throw new Error(
      "MEDICAL_ENCRYPTION_KEY is not configured; the waiver route cannot encrypt or decrypt medical data without it.",
    );
  }

  const key = Buffer.from(env.MEDICAL_ENCRYPTION_KEY, "base64");
  if (key.length !== KEY_LENGTH_BYTES) {
    throw new Error(
      `MEDICAL_ENCRYPTION_KEY must decode to exactly ${KEY_LENGTH_BYTES} bytes (got ${key.length}).`,
    );
  }

  return key;
}

/** Encrypts `plaintext`, authenticating it against `aad` (the waiver's row id). */
export function encryptMedicalText(
  plaintext: string,
  aad: string,
  key: Buffer,
  keyId: string,
): EncryptedField {
  const iv = randomBytes(IV_LENGTH_BYTES);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  cipher.setAAD(Buffer.from(aad, "utf8"));

  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();

  return { ciphertext, iv, tag, keyId };
}

/**
 * Decrypts a field previously produced by `encryptMedicalText`. Throws if the
 * key is wrong, the AAD doesn't match the row it came from, or the ciphertext
 * has been tampered with in any way — GCM authentication fails closed, it
 * never silently returns corrupted plaintext.
 */
export function decryptMedicalText(field: EncryptedPayload, aad: string, key: Buffer): string {
  const decipher = createDecipheriv(ALGORITHM, key, field.iv);
  decipher.setAAD(Buffer.from(aad, "utf8"));
  decipher.setAuthTag(field.tag);

  const plaintext = Buffer.concat([decipher.update(field.ciphertext), decipher.final()]);
  return plaintext.toString("utf8");
}
