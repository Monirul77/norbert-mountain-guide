/*
 * Waiver email templates.
 *
 * The waiver carries special-category health data (the `medical` field), so
 * this module is built to make leaking it structurally difficult rather than
 * merely "unlikely": `WaiverNotificationData` below has no field capable of
 * holding the medical text at all — only `medicalInfoProvided: boolean`. A
 * template or handler cannot embed what it was never given.
 *
 * `toWaiverNotificationData()` is the one place a `WaiverDomain` (which does
 * carry the raw `medical` string) is narrowed down to this shape; the
 * reduction to a boolean happens there and nowhere else.
 *
 * Note: frontend/src/app/waiver/page.tsx collects no email address at all —
 * see `buildWaiverEmails` below for what that means for delivery.
 */
import type { Env } from "../../../config/env.js";
import type { WaiverDomain } from "../../../modules/waiver/waiver.schema.js";
import { escapeHtml, htmlRow, renderLayout, textRow } from "../layout.js";
import type { EmailMessage, RenderedEmail } from "../types.js";

export interface WaiverNotificationData {
  participantName: string;
  /** ISO-8601 timestamp of the submission, as recorded by the database. */
  submittedAt: string;
  /** Whether the `medical` field was non-blank — never the text itself. */
  medicalInfoProvided: boolean;
}

/**
 * The one conversion point from the full `WaiverDomain` (which holds the raw
 * medical text) down to the notification-safe shape. This function is the
 * only thing in the codebase allowed to read `domain.medical` for this
 * purpose, and all it does with it is test for presence.
 */
export function toWaiverNotificationData(
  domain: Pick<WaiverDomain, "participantName" | "medical">,
  submittedAt: string,
): WaiverNotificationData {
  return {
    participantName: domain.participantName,
    submittedAt,
    medicalInfoProvided: Boolean(domain.medical && domain.medical.trim().length > 0),
  };
}

export function renderWaiverGuideNotification(data: WaiverNotificationData): RenderedEmail {
  const subject = `New signed waiver — ${data.participantName}`;

  const text =
    `A liability waiver was signed.\n\n` +
    textRow("Participant", data.participantName) +
    textRow("Submitted", data.submittedAt) +
    textRow("Medical information provided", data.medicalInfoProvided ? "Yes" : "No") +
    `\nThe full signed record, including any medical information declared, is ` +
    `held securely in the database and is not included in this email.\n`;

  const html = renderLayout(
    subject,
    `<p style="margin:0 0 16px;">A liability waiver was signed.</p>` +
      htmlRow("Participant", data.participantName) +
      htmlRow("Submitted", data.submittedAt) +
      htmlRow("Medical information provided", data.medicalInfoProvided ? "Yes" : "No") +
      `<p style="margin:16px 0 0;color:#8a7f6a;font-size:13px;">The full signed record, including any medical information declared, is held securely in the database and is not included in this email.</p>`,
  );

  return { subject, text, html };
}

/**
 * A signer's own confirmation. Deliberately as restrained as the guide
 * notification at this phase: encryption at rest and the full signed-copy
 * PDF are built in Phase 5, so nothing sends medical text anywhere yet —
 * not even back to the person who wrote it.
 */
export function renderWaiverUserConfirmation(data: WaiverNotificationData): RenderedEmail {
  const subject = "Your signed waiver has been received";

  const text =
    `Hello ${data.participantName},\n\n` +
    `We've received your signed waiver, dated ${data.submittedAt}. ` +
    `A copy for your records will follow separately.\n\n` +
    `If anything about this needs correcting, please get in touch.\n`;

  const html = renderLayout(
    subject,
    `<p style="margin:0 0 16px;">Hello ${escapeHtml(data.participantName)},</p>` +
      `<p style="margin:0 0 16px;">We've received your signed waiver, dated ${escapeHtml(data.submittedAt)}. A copy for your records will follow separately.</p>` +
      `<p style="margin:16px 0 0;color:#8a7f6a;font-size:13px;">If anything about this needs correcting, please get in touch.</p>`,
  );

  return { subject, text, html };
}

export interface WaiverEmails {
  guide: EmailMessage;
  /**
   * There is currently nowhere to send this: the waiver form collects no
   * email address (see the module docblock). It only exists when a caller
   * supplies `recipient` below — which, as of Phase 5, no caller does, since
   * `WaiverDomain` has no email field to supply it from. This is deliberate,
   * not an oversight: "do not invent a signer email." The parameter stays
   * ready for a future frontend change or a signer-supplied address, without
   * the template itself needing to change.
   */
  user?: EmailMessage;
}

export interface WaiverPdfAttachment {
  /** The complete rendered waiver PDF. */
  content: Buffer;
  filename: string;
}

export function buildWaiverEmails(
  domain: Pick<WaiverDomain, "participantName" | "medical">,
  submittedAt: string,
  env: Pick<Env, "MAIL_FROM" | "GUIDE_EMAIL">,
  options: {
    /** A verified address to send the signer's own confirmation (with PDF) to. Omit when none exists. */
    recipientEmail?: string;
    /** The signer's full signed-copy attachment — only used when `recipientEmail` is also given. */
    pdf?: WaiverPdfAttachment;
  } = {},
): WaiverEmails {
  const notificationData = toWaiverNotificationData(domain, submittedAt);
  const guideNotification = renderWaiverGuideNotification(notificationData);

  const guide: EmailMessage = {
    to: env.GUIDE_EMAIL,
    from: env.MAIL_FROM,
    ...guideNotification,
  };

  if (!options.recipientEmail) {
    return { guide };
  }

  const userConfirmation = renderWaiverUserConfirmation(notificationData);
  return {
    guide,
    user: {
      to: options.recipientEmail,
      from: env.MAIL_FROM,
      ...userConfirmation,
      ...(options.pdf
        ? {
            attachments: [
              { filename: options.pdf.filename, content: options.pdf.content, contentType: "application/pdf" },
            ],
          }
        : {}),
    },
  };
}
