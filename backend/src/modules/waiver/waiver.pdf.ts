/*
 * The waiver's PDF record, rendered with PDFKit.
 *
 * Deliberately contains NO medical text — only whether medical information
 * was declared (a boolean), mirroring `src/lib/email/templates/waiver.ts`'s
 * `WaiverNotificationData`. This keeps the PDF safe to store, and safe to one
 * day email to a verified signer, without the medical-text redaction
 * guarantee depending on every future caller remembering to redact it.
 *
 * COMPLIANCE ASSUMPTION — see README "Waiver compliance notes": a complete
 * legal record arguably includes the medical declaration itself, which this
 * PDF omits by design. This trade favours minimizing where special-category
 * data can leak over completeness of the printed document. The medical text
 * remains recoverable from the encrypted `medical_ciphertext` column via the
 * audited `read-waiver-medical` CLI. Flagged for legal review.
 */
import PDFDocument from "pdfkit";

export interface WaiverPdfData {
  participantName: string;
  dateOfBirth: string | null;
  emergencyContactName: string;
  emergencyContactPhone: string;
  medicalPresent: boolean;
  acknowledgementTexts: string[];
  acknowledgements: boolean[];
  signatureTyped: string;
  signedOn: string;
  /** Server-truth timestamp, ISO-8601 UTC. */
  signedAt: string;
  submissionIp: string;
  documentVersion: string;
  recordHash: string;
  retentionUntil: string;
}

const PAGE_MARGIN = 56;

/** Renders the waiver PDF and resolves with its complete bytes. */
export function buildWaiverPdf(data: WaiverPdfData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margin: PAGE_MARGIN,
      info: { Title: "Signed Waiver" },
      // Uncompressed: this is a low-volume legal document, not a high-traffic
      // asset, and keeping its text streams readable makes both the record
      // hash's presence and the acknowledgement wording directly verifiable
      // with a plain text search of the file — including in the test suite.
      compress: false,
    });
    const chunks: Buffer[] = [];

    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    doc
      .font("Helvetica-Bold")
      .fontSize(18)
      .text("Norbert Mountain Guide", { align: "left" })
      .fontSize(13)
      .text("Acknowledgement of Risk — Signed Waiver", { align: "left" })
      .moveDown(0.5)
      .font("Helvetica")
      .fontSize(9)
      .fillColor("#6b6b6b")
      .text(`Document version: ${data.documentVersion}`)
      .fillColor("black")
      .moveDown(1);

    const field = (label: string, value: string): void => {
      doc
        .font("Helvetica-Bold")
        .fontSize(10)
        .text(label, { continued: true })
        .font("Helvetica")
        .text(` ${value}`);
    };

    doc.fontSize(12).font("Helvetica-Bold").text("Participant").moveDown(0.3);
    field("Name:", data.participantName);
    field("Date of birth:", data.dateOfBirth ?? "Not provided");
    field("Emergency contact:", `${data.emergencyContactName} (${data.emergencyContactPhone})`);
    field("Medical information declared:", data.medicalPresent ? "Yes" : "No");
    doc.moveDown(1);

    doc.fontSize(12).font("Helvetica-Bold").text("Acknowledgements").moveDown(0.3);
    data.acknowledgementTexts.forEach((text, i) => {
      const accepted = data.acknowledgements[i] === true;
      doc
        .font("Helvetica")
        .fontSize(10)
        .text(`${accepted ? "[x]" : "[ ]"} ${text}`, { paragraphGap: 4 });
    });
    doc.moveDown(1);

    doc.fontSize(12).font("Helvetica-Bold").text("Signature").moveDown(0.3);
    doc.font("Helvetica-Oblique").fontSize(14).text(data.signatureTyped).moveDown(0.2);
    doc.font("Helvetica").fontSize(10);
    field("Date signed (as entered):", data.signedOn);
    field("Recorded at (server, UTC):", data.signedAt);
    field("Submission IP address:", data.submissionIp);
    doc.moveDown(1);

    doc.fontSize(12).font("Helvetica-Bold").text("Record integrity").moveDown(0.3);
    field("Record hash (SHA-256):", data.recordHash);
    field("Retained until:", data.retentionUntil);
    doc.moveDown(1);

    doc
      .fontSize(8)
      .fillColor("#6b6b6b")
      .text(
        "This document is an automatically generated copy of a liability waiver submitted " +
          "through the Norbert Mountain Guide website. The record hash above can be used to " +
          "verify this copy against the original database record.",
      );

    doc.end();
  });
}
