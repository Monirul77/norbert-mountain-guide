import { describe, expect, it } from "vitest";

import { buildWaiverPdf, type WaiverPdfData } from "../../../src/modules/waiver/waiver.pdf.js";
import { extractPdfText } from "../../helpers/pdfText.js";

const SECRET_MEDICAL_TEXT = "severe peanut allergy, carries an EpiPen at all times";

const baseData: WaiverPdfData = {
  participantName: "Anna Berger",
  dateOfBirth: "1991-04-02",
  emergencyContactName: "Felix Berger",
  emergencyContactPhone: "+43 660 1234567",
  medicalPresent: true,
  acknowledgementTexts: ["I accept the risk.", "I will follow instructions."],
  acknowledgements: [true, false],
  signatureTyped: "Anna Berger",
  signedOn: "2026-10-09",
  signedAt: "2026-10-09T10:00:00.000Z",
  submissionIp: "203.0.113.9",
  documentVersion: "waiver-2026-01",
  recordHash: "deadbeefcafe0123456789abcdef0123456789abcdef0123456789abcdef01",
  retentionUntil: "2033-10-09",
};

describe("buildWaiverPdf — integrity", () => {
  it("produces a well-formed PDF", async () => {
    const pdf = await buildWaiverPdf(baseData);
    expect(pdf.subarray(0, 5).toString("ascii")).toBe("%PDF-");
    expect(pdf.length).toBeGreaterThan(500);
  });
});

describe("buildWaiverPdf — content", () => {
  it("includes the participant name, emergency contact, signature, IP, hash, version and retention date", async () => {
    const pdf = await buildWaiverPdf(baseData);
    const text = await extractPdfText(pdf);

    expect(text).toContain("Anna Berger");
    expect(text).toContain("Felix Berger");
    expect(text).toContain("+43 660 1234567");
    expect(text).toContain("203.0.113.9");
    expect(text).toContain(baseData.recordHash);
    expect(text).toContain("waiver-2026-01");
    expect(text).toContain("2033-10-09");
    expect(text).toContain("2026-10-09T10:00:00.000Z");
  });

  it("prints each acknowledgement's exact wording with a checked/unchecked marker", async () => {
    const pdf = await buildWaiverPdf(baseData);
    const text = await extractPdfText(pdf);

    expect(text).toContain("[x] I accept the risk.");
    expect(text).toContain("[ ] I will follow instructions.");
  });

  it("states whether medical information was declared, as a yes/no line only", async () => {
    const withMedical = await extractPdfText(await buildWaiverPdf({ ...baseData, medicalPresent: true }));
    const withoutMedical = await extractPdfText(
      await buildWaiverPdf({ ...baseData, medicalPresent: false }),
    );

    expect(withMedical).toContain("Medical information declared: Yes");
    expect(withoutMedical).toContain("Medical information declared: No");
  });

  it("shows 'Not provided' when date of birth is absent", async () => {
    const pdf = await buildWaiverPdf({ ...baseData, dateOfBirth: null });
    const text = await extractPdfText(pdf);
    expect(text).toContain("Not provided");
  });
});

describe("buildWaiverPdf — never contains medical text", () => {
  it("has no trace of medical text anywhere in the rendered document, by construction", async () => {
    // WaiverPdfData has no field capable of holding medical text at all —
    // this test documents that guarantee rather than relying on a redaction
    // step that could be forgotten. There is nowhere to even pass the secret.
    const pdf = await buildWaiverPdf(baseData);
    const text = await extractPdfText(pdf);
    expect(text).not.toContain(SECRET_MEDICAL_TEXT);
    expect(JSON.stringify(baseData)).not.toContain(SECRET_MEDICAL_TEXT);
  });
});
