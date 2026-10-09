import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";

import {
  decryptMedicalText,
  encryptMedicalText,
  loadMedicalEncryptionKey,
  type EncryptedField,
} from "../../src/lib/crypto.js";

const VALID_KEY_B64 = Buffer.alloc(32, 1).toString("base64");
const OTHER_KEY_B64 = Buffer.alloc(32, 2).toString("base64");

describe("loadMedicalEncryptionKey", () => {
  it("decodes a valid base64 32-byte key", () => {
    const key = loadMedicalEncryptionKey({ MEDICAL_ENCRYPTION_KEY: VALID_KEY_B64 });
    expect(key).toHaveLength(32);
  });

  it("throws a plain Error (not a 4xx-shaped one) when the key is missing", () => {
    expect(() => loadMedicalEncryptionKey({ MEDICAL_ENCRYPTION_KEY: undefined })).toThrow(
      /not configured/i,
    );
  });

  it("throws when the decoded key is the wrong length", () => {
    const tooShort = Buffer.alloc(16, 1).toString("base64");
    expect(() => loadMedicalEncryptionKey({ MEDICAL_ENCRYPTION_KEY: tooShort })).toThrow(
      /32 bytes/,
    );
  });
});

describe("encryptMedicalText / decryptMedicalText — round trip", () => {
  const key = loadMedicalEncryptionKey({ MEDICAL_ENCRYPTION_KEY: VALID_KEY_B64 });

  it("decrypts back to the original plaintext with the same key and AAD", () => {
    const plaintext = "Severe allergy to penicillin; carries an EpiPen.";
    const aad = "waiver-id-123";
    const encrypted = encryptMedicalText(plaintext, aad, key, "v1");

    expect(decryptMedicalText(encrypted, aad, key)).toBe(plaintext);
  });

  it("produces a different IV (and ciphertext) on every call, even for identical input", () => {
    const a = encryptMedicalText("same text", "aad", key, "v1");
    const b = encryptMedicalText("same text", "aad", key, "v1");
    expect(a.iv.equals(b.iv)).toBe(false);
    expect(a.ciphertext.equals(b.ciphertext)).toBe(false);
  });

  it("records the keyId it was encrypted with", () => {
    const encrypted = encryptMedicalText("text", "aad", key, "v7");
    expect(encrypted.keyId).toBe("v7");
  });

  it("round-trips unicode and empty-ish edge content correctly", () => {
    const plaintext = "Peanut allergy — très sévère. 🥜⚠️";
    const encrypted = encryptMedicalText(plaintext, "aad", key, "v1");
    expect(decryptMedicalText(encrypted, "aad", key)).toBe(plaintext);
  });
});

describe("tamper detection and key/AAD mismatches", () => {
  const key = loadMedicalEncryptionKey({ MEDICAL_ENCRYPTION_KEY: VALID_KEY_B64 });
  const otherKey = loadMedicalEncryptionKey({ MEDICAL_ENCRYPTION_KEY: OTHER_KEY_B64 });

  function encryptSample(): EncryptedField {
    return encryptMedicalText("confidential medical notes", "waiver-abc", key, "v1");
  }

  it("fails to decrypt with the wrong key", () => {
    const encrypted = encryptSample();
    expect(() => decryptMedicalText(encrypted, "waiver-abc", otherKey)).toThrow();
  });

  it("fails to decrypt with the wrong AAD — this is what prevents replaying ciphertext onto another row", () => {
    const encrypted = encryptSample();
    expect(() => decryptMedicalText(encrypted, "a-different-waiver-id", key)).toThrow();
  });

  it("fails to decrypt when the ciphertext has been flipped by even one byte", () => {
    const encrypted = encryptSample();
    const tampered = Buffer.from(encrypted.ciphertext);
    tampered[0] = (tampered[0] ?? 0) ^ 0xff;
    expect(() => decryptMedicalText({ ...encrypted, ciphertext: tampered }, "waiver-abc", key)).toThrow();
  });

  it("fails to decrypt when the auth tag has been altered", () => {
    const encrypted = encryptSample();
    const tamperedTag = Buffer.from(encrypted.tag);
    tamperedTag[0] = (tamperedTag[0] ?? 0) ^ 0xff;
    expect(() => decryptMedicalText({ ...encrypted, tag: tamperedTag }, "waiver-abc", key)).toThrow();
  });

  it("fails to decrypt with a corrupted IV", () => {
    const encrypted = encryptSample();
    const badIv = randomBytes(12);
    expect(() => decryptMedicalText({ ...encrypted, iv: badIv }, "waiver-abc", key)).toThrow();
  });
});
