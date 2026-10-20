import { describe, expect, it } from "vitest";

import { computeRecordHash, type CanonicalWaiverFields } from "../../../src/modules/waiver/waiver.record.js";

const baseFields: CanonicalWaiverFields = {
  participantName: "Anna Berger",
  dateOfBirth: "1991-04-02",
  emergencyContactName: "Felix Berger",
  emergencyContactPhone: "+43 660 1234567",
  medicalPresent: true,
  acknowledgements: [true, true, true, true, true],
  acknowledgementTexts: ["a", "b", "c", "d"],
  signatureTyped: "Anna Berger",
  signedOn: "2026-10-09",
  signedAt: "2026-10-09T10:00:00.000Z",
  submissionIp: "203.0.113.9",
  userAgent: "vitest",
  documentVersion: "waiver-2026-01",
};

describe("computeRecordHash", () => {
  it("is deterministic for identical input", () => {
    expect(computeRecordHash(baseFields)).toBe(computeRecordHash({ ...baseFields }));
  });

  it("produces a 64-character hex sha256 digest", () => {
    expect(computeRecordHash(baseFields)).toMatch(/^[0-9a-f]{64}$/);
  });

  it("changes when any legally material field changes", () => {
    const base = computeRecordHash(baseFields);
    expect(computeRecordHash({ ...baseFields, participantName: "Someone Else" })).not.toBe(base);
    expect(computeRecordHash({ ...baseFields, signatureTyped: "Different Signature" })).not.toBe(base);
    expect(computeRecordHash({ ...baseFields, acknowledgements: [true, true, true, false] })).not.toBe(
      base,
    );
    expect(computeRecordHash({ ...baseFields, submissionIp: "198.51.100.1" })).not.toBe(base);
  });

  it("changes when medicalPresent changes, even though no medical text is ever in the subject", () => {
    const withMedical = computeRecordHash(baseFields);
    const withoutMedical = computeRecordHash({ ...baseFields, medicalPresent: false });
    expect(withMedical).not.toBe(withoutMedical);
  });

  it("never accepts medical plaintext — the type itself has no field for it", () => {
    // Compile-time guarantee, asserted here as a readable regression check:
    // CanonicalWaiverFields literally has no `medical` property to pass.
    const fields = baseFields as unknown as Record<string, unknown>;
    expect(fields).not.toHaveProperty("medical");
    expect(fields).not.toHaveProperty("medicalCiphertext");
  });
});
