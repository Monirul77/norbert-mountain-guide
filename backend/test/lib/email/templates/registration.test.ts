import { describe, expect, it } from "vitest";

import {
  buildRegistrationEmails,
  renderRegistrationGuideNotification,
  renderRegistrationUserConfirmation,
} from "../../../../src/lib/email/templates/registration.js";
import type { RegistrationDomain } from "../../../../src/modules/registration/registration.schema.js";

const domain: RegistrationDomain = {
  name: "Anna Berger",
  email: "anna@example.at",
  phone: "+43 660 1234567",
  expedition: "Mont Blanc",
  preferredDates: "Late February 2026",
  groupSize: "2 people",
  experienceLevel: "Some experience",
  message: "Looking forward to it.",
  contactConsent: true,
};

const meta = { submittedAt: "2026-10-09T10:00:00.000Z" };
const env = { MAIL_FROM: "Norbert Mountain Guide <no-reply@localhost>", GUIDE_EMAIL: "guide@localhost" };

describe("registration — guide notification", () => {
  it("includes the expedition in the subject when present", () => {
    const { subject } = renderRegistrationGuideNotification(domain, meta);
    expect(subject).toContain("Anna Berger");
    expect(subject).toContain("Mont Blanc");
  });

  it("omits the expedition from the subject when absent", () => {
    const { subject } = renderRegistrationGuideNotification({ ...domain, expedition: undefined }, meta);
    expect(subject).not.toContain("—  —");
  });

  it("includes every submitted field in both bodies", () => {
    const { text, html } = renderRegistrationGuideNotification(domain, meta);
    for (const value of [
      domain.name,
      domain.email,
      domain.phone!,
      domain.expedition!,
      domain.preferredDates!,
      domain.groupSize!,
      domain.experienceLevel!,
      domain.message!,
    ]) {
      expect(text).toContain(value);
      expect(html).toContain(value);
    }
  });

  it("escapes a submitted message in the HTML body", () => {
    const { html } = renderRegistrationGuideNotification(
      { ...domain, message: "<script>alert(1)</script>" },
      meta,
    );
    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).toContain("&lt;script&gt;");
  });
});

describe("registration — user confirmation", () => {
  it("greets the submitter by name and echoes back key fields", () => {
    const { text } = renderRegistrationUserConfirmation(domain, meta);
    expect(text).toContain("Hello Anna Berger");
    expect(text).toContain("Mont Blanc");
  });
});

describe("buildRegistrationEmails", () => {
  it("addresses the guide message to GUIDE_EMAIL with replyTo the submitter", () => {
    const { guide } = buildRegistrationEmails(domain, meta, env);
    expect(guide.to).toBe(env.GUIDE_EMAIL);
    expect(guide.replyTo).toBe(domain.email);
    expect(guide.from).toBe(env.MAIL_FROM);
  });

  it("addresses the user message to the submitter with replyTo the guide", () => {
    const { user } = buildRegistrationEmails(domain, meta, env);
    expect(user.to).toBe(domain.email);
    expect(user.replyTo).toBe(env.GUIDE_EMAIL);
  });

  it("always produces a user confirmation — email is a required field on this form", () => {
    const { user } = buildRegistrationEmails(domain, meta, env);
    expect(user).toBeDefined();
  });
});
