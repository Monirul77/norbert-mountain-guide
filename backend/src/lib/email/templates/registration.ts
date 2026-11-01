/*
 * Registration (booking enquiry) email templates.
 */
import type { Env } from "../../../config/env.js";
import type { RegistrationDomain } from "../../../modules/registration/registration.schema.js";
import { escapeHtml, htmlRow, renderLayout, textRow } from "../layout.js";
import type { EmailMessage, RenderedEmail } from "../types.js";

export interface EmailMeta {
  /** ISO-8601 timestamp of the submission, as recorded by the database. */
  submittedAt: string;
}

export function renderRegistrationGuideNotification(
  data: RegistrationDomain,
  meta: EmailMeta,
): RenderedEmail {
  const subject = data.expedition
    ? `New registration enquiry — ${data.name} — ${data.expedition}`
    : `New registration enquiry — ${data.name}`;

  const text =
    `A new registration enquiry was submitted.\n\n` +
    textRow("Name", data.name) +
    textRow("Email", data.email) +
    textRow("Phone", data.phone) +
    textRow("Expedition", data.expedition) +
    textRow("Preferred dates", data.preferredDates) +
    textRow("Group size", data.groupSize) +
    textRow("Experience level", data.experienceLevel) +
    textRow("Message", data.message) +
    textRow("May contact about this enquiry", data.contactConsent ? "Yes" : "No") +
    textRow("Submitted", meta.submittedAt) +
    `\nReply directly to this email to respond to ${data.name}.\n`;

  const html = renderLayout(
    subject,
    `<p style="margin:0 0 16px;">A new registration enquiry was submitted.</p>` +
      htmlRow("Name", data.name) +
      htmlRow("Email", data.email) +
      htmlRow("Phone", data.phone) +
      htmlRow("Expedition", data.expedition) +
      htmlRow("Preferred dates", data.preferredDates) +
      htmlRow("Group size", data.groupSize) +
      htmlRow("Experience level", data.experienceLevel) +
      htmlRow("Message", data.message) +
      htmlRow("May contact about this enquiry", data.contactConsent ? "Yes" : "No") +
      htmlRow("Submitted", meta.submittedAt) +
      `<p style="margin:16px 0 0;color:#8a7f6a;font-size:13px;">Reply directly to this email to respond to ${escapeHtml(data.name)}.</p>`,
  );

  return { subject, text, html };
}

export function renderRegistrationUserConfirmation(
  data: RegistrationDomain,
  meta: EmailMeta,
): RenderedEmail {
  const subject = "We've received your enquiry";

  const text =
    `Hello ${data.name},\n\n` +
    `Thank you for your registration enquiry${data.expedition ? ` for ${data.expedition}` : ""}. ` +
    `Norbert reads every enquiry personally and usually replies within 48 hours.\n\n` +
    `Here is what you sent us:\n\n` +
    textRow("Expedition", data.expedition) +
    textRow("Preferred dates", data.preferredDates) +
    textRow("Group size", data.groupSize) +
    textRow("Experience level", data.experienceLevel) +
    textRow("Message", data.message) +
    textRow("Submitted", meta.submittedAt) +
    `\nIf anything above isn't right, just reply to this email.\n`;

  const html = renderLayout(
    subject,
    `<p style="margin:0 0 16px;">Hello ${escapeHtml(data.name)},</p>` +
      `<p style="margin:0 0 16px;">Thank you for your registration enquiry${data.expedition ? ` for ${escapeHtml(data.expedition)}` : ""}. Norbert reads every enquiry personally and usually replies within 48 hours.</p>` +
      `<p style="margin:0 0 8px;">Here is what you sent us:</p>` +
      htmlRow("Expedition", data.expedition) +
      htmlRow("Preferred dates", data.preferredDates) +
      htmlRow("Group size", data.groupSize) +
      htmlRow("Experience level", data.experienceLevel) +
      htmlRow("Message", data.message) +
      htmlRow("Submitted", meta.submittedAt) +
      `<p style="margin:16px 0 0;color:#8a7f6a;font-size:13px;">If anything above isn't right, just reply to this email.</p>`,
  );

  return { subject, text, html };
}

export interface RegistrationEmails {
  guide: EmailMessage;
  user: EmailMessage;
}

/** Assembles both messages, ready to hand to `sendTransactionalEmails`. */
export function buildRegistrationEmails(
  data: RegistrationDomain,
  meta: EmailMeta,
  env: Pick<Env, "MAIL_FROM" | "GUIDE_EMAIL">,
): RegistrationEmails {
  const guideNotification = renderRegistrationGuideNotification(data, meta);
  const userConfirmation = renderRegistrationUserConfirmation(data, meta);

  return {
    guide: {
      to: env.GUIDE_EMAIL,
      from: env.MAIL_FROM,
      replyTo: data.email,
      ...guideNotification,
    },
    user: {
      to: data.email,
      from: env.MAIL_FROM,
      replyTo: env.GUIDE_EMAIL,
      ...userConfirmation,
    },
  };
}
