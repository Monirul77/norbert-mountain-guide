import { describe, expect, it } from "vitest";

import { buildFeedbackEmails, renderFeedbackGuideNotification } from "../../../../src/lib/email/templates/feedback.js";
import type { FeedbackDomain } from "../../../../src/modules/feedback/feedback.schema.js";

const meta = { submittedAt: "2026-10-09T10:00:00.000Z" };
const env = { MAIL_FROM: "Norbert Mountain Guide <no-reply@localhost>", GUIDE_EMAIL: "guide@localhost" };

const withEmail: FeedbackDomain = {
  name: "Anna",
  email: "anna@example.at",
  expedition: "Matterhorn",
  rating: "Excellent",
  positives: "Everything.",
  improvements: "Nothing.",
  recommend: "Yes, definitely",
  testimonialConsent: true,
};

const anonymous: FeedbackDomain = {
  testimonialConsent: false,
};

describe("feedback — guide notification", () => {
  it("names the submitter when given", () => {
    const { subject } = renderFeedbackGuideNotification(withEmail, meta);
    expect(subject).toContain("Anna");
  });

  it("falls back to 'An anonymous submitter' when no name was given", () => {
    const { subject, text } = renderFeedbackGuideNotification(anonymous, meta);
    expect(subject).toContain("An anonymous submitter");
    expect(text).not.toContain("undefined");
  });

  it("mentions the reply-directly hint only when an email was given", () => {
    const withEmailBody = renderFeedbackGuideNotification(withEmail, meta);
    const anonymousBody = renderFeedbackGuideNotification(anonymous, meta);
    expect(withEmailBody.text).toContain("Reply directly");
    expect(anonymousBody.text).not.toContain("Reply directly");
  });
});

describe("buildFeedbackEmails — missing optional email", () => {
  it("produces no user confirmation when no email was submitted", () => {
    const { user } = buildFeedbackEmails(anonymous, meta, env);
    expect(user).toBeUndefined();
  });

  it("still produces a guide notification when no email was submitted", () => {
    const { guide } = buildFeedbackEmails(anonymous, meta, env);
    expect(guide.to).toBe(env.GUIDE_EMAIL);
    expect(guide.replyTo).toBeUndefined();
  });

  it("produces both messages when an email was submitted", () => {
    const { guide, user } = buildFeedbackEmails(withEmail, meta, env);
    expect(guide.replyTo).toBe(withEmail.email);
    expect(user).toBeDefined();
    expect(user?.to).toBe(withEmail.email);
    expect(user?.replyTo).toBe(env.GUIDE_EMAIL);
  });
});
