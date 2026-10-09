/*
 * Feedback email templates.
 *
 * Unlike the other three forms, neither `name` nor `email` is required here
 * (see frontend/src/app/feedback/page.tsx), so a user confirmation can only
 * be sent when an email was actually given.
 */
import type { Env } from "../../../config/env.js";
import type { FeedbackDomain } from "../../../modules/feedback/feedback.schema.js";
import { escapeHtml, htmlRow, renderLayout, textRow } from "../layout.js";
import type { EmailMessage, RenderedEmail } from "../types.js";
import type { EmailMeta } from "./registration.js";

export function renderFeedbackGuideNotification(
  data: FeedbackDomain,
  meta: EmailMeta,
): RenderedEmail {
  const who = data.name ?? "An anonymous submitter";
  const subject = data.expedition
    ? `New feedback — ${who} — ${data.expedition}`
    : `New feedback — ${who}`;

  const text =
    `New feedback was submitted.\n\n` +
    textRow("Name", data.name) +
    textRow("Email", data.email) +
    textRow("Expedition", data.expedition) +
    textRow("Overall rating", data.rating) +
    textRow("What went well", data.positives) +
    textRow("What could be better", data.improvements) +
    textRow("Would recommend", data.recommend) +
    textRow("May publish as an anonymous testimonial", data.testimonialConsent ? "Yes" : "No") +
    textRow("Submitted", meta.submittedAt) +
    (data.email ? `\nReply directly to this email to respond to ${data.name ?? "the submitter"}.\n` : "");

  const html = renderLayout(
    subject,
    `<p style="margin:0 0 16px;">New feedback was submitted.</p>` +
      htmlRow("Name", data.name) +
      htmlRow("Email", data.email) +
      htmlRow("Expedition", data.expedition) +
      htmlRow("Overall rating", data.rating) +
      htmlRow("What went well", data.positives) +
      htmlRow("What could be better", data.improvements) +
      htmlRow("Would recommend", data.recommend) +
      htmlRow("May publish as an anonymous testimonial", data.testimonialConsent ? "Yes" : "No") +
      htmlRow("Submitted", meta.submittedAt) +
      (data.email
        ? `<p style="margin:16px 0 0;color:#8a7f6a;font-size:13px;">Reply directly to this email to respond to ${escapeHtml(data.name ?? "the submitter")}.</p>`
        : ""),
  );

  return { subject, text, html };
}

export function renderFeedbackUserConfirmation(
  data: FeedbackDomain,
  meta: EmailMeta,
): RenderedEmail {
  const subject = "Thank you for your feedback";
  const greeting = data.name ? `Hello ${data.name},` : "Hello,";

  const text =
    `${greeting}\n\n` +
    `Thank you for taking the time to share your experience. Your reflections help keep every journey improving.\n\n` +
    `Here is what you sent us:\n\n` +
    textRow("Expedition", data.expedition) +
    textRow("Overall rating", data.rating) +
    textRow("What went well", data.positives) +
    textRow("What could be better", data.improvements) +
    textRow("Submitted", meta.submittedAt);

  const html = renderLayout(
    subject,
    `<p style="margin:0 0 16px;">${escapeHtml(greeting)}</p>` +
      `<p style="margin:0 0 16px;">Thank you for taking the time to share your experience. Your reflections help keep every journey improving.</p>` +
      `<p style="margin:0 0 8px;">Here is what you sent us:</p>` +
      htmlRow("Expedition", data.expedition) +
      htmlRow("Overall rating", data.rating) +
      htmlRow("What went well", data.positives) +
      htmlRow("What could be better", data.improvements) +
      htmlRow("Submitted", meta.submittedAt),
  );

  return { subject, text, html };
}

export interface FeedbackEmails {
  guide: EmailMessage;
  /** Only present when the (optional) `email` field was provided. */
  user?: EmailMessage;
}

export function buildFeedbackEmails(
  data: FeedbackDomain,
  meta: EmailMeta,
  env: Pick<Env, "MAIL_FROM" | "GUIDE_EMAIL">,
): FeedbackEmails {
  const guideNotification = renderFeedbackGuideNotification(data, meta);

  const guide: EmailMessage = {
    to: env.GUIDE_EMAIL,
    from: env.MAIL_FROM,
    replyTo: data.email,
    ...guideNotification,
  };

  if (!data.email) {
    return { guide };
  }

  const userConfirmation = renderFeedbackUserConfirmation(data, meta);
  return {
    guide,
    user: {
      to: data.email,
      from: env.MAIL_FROM,
      replyTo: env.GUIDE_EMAIL,
      ...userConfirmation,
    },
  };
}
