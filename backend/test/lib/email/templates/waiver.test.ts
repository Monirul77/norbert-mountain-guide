import { describe, expect, it } from "vitest";

import {
  buildWaiverEmails,
  renderWaiverGuideNotification,
  renderWaiverUserConfirmation,
  toWaiverNotificationData,
} from "../../../../src/lib/email/templates/waiver.js";
import type { WaiverDomain } from "../../../../src/modules/waiver/waiver.schema.js";

const MEDICAL_SECRET = "has a severe nut allergy and takes daily medication for a heart condition";

const domainWithMedical: Pick<WaiverDomain, "participantName" | "medical"> = {
  participantName: "Anna Berger",
  medical: MEDICAL_SECRET,
};

const domainWithoutMedical: Pick<WaiverDomain, "participantName" | "medical"> = {
  participantName: "Felix Gruber",
  medical: undefined,
};

const submittedAt = "2026-10-09T10:00:00.000Z";
const env = { MAIL_FROM: "Norbert Mountain Guide <no-reply@localhost>", GUIDE_EMAIL: "guide@localhost" };

describe("toWaiverNotificationData", () => {
  it("reduces a present medical field to medicalInfoProvided: true, dropping the text", () => {
    const data = toWaiverNotificationData(domainWithMedical, submittedAt);
    expect(data.medicalInfoProvided).toBe(true);
    expect(data).not.toHaveProperty("medical");
    expect(JSON.stringify(data)).not.toContain(MEDICAL_SECRET);
  });

  it("reduces an absent medical field to medicalInfoProvided: false", () => {
    const data = toWaiverNotificationData(domainWithoutMedical, submittedAt);
    expect(data.medicalInfoProvided).toBe(false);
  });

  it("treats a whitespace-only medical field as not provided", () => {
    const data = toWaiverNotificationData({ participantName: "Anna", medical: "   " }, submittedAt);
    expect(data.medicalInfoProvided).toBe(false);
  });
});

describe("waiver guide notification — never includes medical information", () => {
  it("contains only the participant's name, the submission date, and a yes/no flag", () => {
    const data = toWaiverNotificationData(domainWithMedical, submittedAt);
    const { subject, text, html } = renderWaiverGuideNotification(data);

    for (const output of [subject, text, html]) {
      expect(output).not.toContain(MEDICAL_SECRET);
    }
    expect(text).toContain("Anna Berger");
    expect(text).toContain(submittedAt);
    expect(text).toContain("Medical information provided: Yes");
  });

  it("reports 'No' when no medical information was declared", () => {
    const data = toWaiverNotificationData(domainWithoutMedical, submittedAt);
    const { text } = renderWaiverGuideNotification(data);
    expect(text).toContain("Medical information provided: No");
  });

  it("states that the full record, including any medical information, lives in the database — not in this email", () => {
    const data = toWaiverNotificationData(domainWithMedical, submittedAt);
    const { text } = renderWaiverGuideNotification(data);
    expect(text.toLowerCase()).toContain("not included in this email");
  });
});

describe("waiver user confirmation — also never includes medical information", () => {
  it("contains no medical text, even for the signer's own confirmation", () => {
    const data = toWaiverNotificationData(domainWithMedical, submittedAt);
    const { text, html } = renderWaiverUserConfirmation(data);
    expect(text).not.toContain(MEDICAL_SECRET);
    expect(html).not.toContain(MEDICAL_SECRET);
    expect(text).toContain("Anna Berger");
  });
});

describe("buildWaiverEmails", () => {
  it("addresses the guide notification to GUIDE_EMAIL", () => {
    const { guide } = buildWaiverEmails(domainWithMedical, submittedAt, env);
    expect(guide.to).toBe(env.GUIDE_EMAIL);
    expect(guide.from).toBe(env.MAIL_FROM);
  });

  it("never embeds the medical text anywhere in the assembled guide message", () => {
    const { guide } = buildWaiverEmails(domainWithMedical, submittedAt, env);
    expect(guide.text).not.toContain(MEDICAL_SECRET);
    expect(guide.html).not.toContain(MEDICAL_SECRET);
    expect(guide.subject).not.toContain(MEDICAL_SECRET);
  });

  it("produces no user message — the waiver form collects no email address", () => {
    const { user } = buildWaiverEmails(domainWithMedical, submittedAt, env);
    expect(user).toBeUndefined();
  });
});

describe("buildWaiverEmails — dormant signer-confirmation path", () => {
  // The waiver form collects no email today, so `recipientEmail` is never
  // actually passed by waiver.routes.ts. These tests cover the path anyway,
  // since it exists precisely so a future caller can use it without changing
  // this file — see buildWaiverEmails' own doc comment.

  it("produces a user message only when a recipientEmail is explicitly supplied", () => {
    const withAddress = buildWaiverEmails(domainWithMedical, submittedAt, env, {
      recipientEmail: "anna@example.at",
    });
    expect(withAddress.user?.to).toBe("anna@example.at");

    const withoutAddress = buildWaiverEmails(domainWithMedical, submittedAt, env);
    expect(withoutAddress.user).toBeUndefined();
  });

  it("attaches the PDF only when both a recipientEmail and a pdf are supplied", () => {
    const pdfContent = Buffer.from("%PDF-fake");
    const { user } = buildWaiverEmails(domainWithMedical, submittedAt, env, {
      recipientEmail: "anna@example.at",
      pdf: { content: pdfContent, filename: "waiver.pdf" },
    });

    expect(user?.attachments).toEqual([
      { filename: "waiver.pdf", content: pdfContent, contentType: "application/pdf" },
    ]);
  });

  it("omits attachments when a recipientEmail is given but no pdf is", () => {
    const { user } = buildWaiverEmails(domainWithMedical, submittedAt, env, {
      recipientEmail: "anna@example.at",
    });
    expect(user?.attachments).toBeUndefined();
  });

  it("still never includes medical text in the signer's own confirmation", () => {
    const { user } = buildWaiverEmails(domainWithMedical, submittedAt, env, {
      recipientEmail: "anna@example.at",
    });
    expect(user?.text).not.toContain(MEDICAL_SECRET);
    expect(user?.html).not.toContain(MEDICAL_SECRET);
  });
});
