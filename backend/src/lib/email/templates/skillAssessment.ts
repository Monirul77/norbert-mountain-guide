/*
 * Skill assessment email templates.
 */
import type { Env } from "../../../config/env.js";
import type { SkillAssessmentDomain } from "../../../modules/skillAssessment/skillAssessment.schema.js";
import { escapeHtml, htmlRow, renderLayout, textRow } from "../layout.js";
import type { EmailMessage, RenderedEmail } from "../types.js";
import type { EmailMeta } from "./registration.js";

/** Renders the ticked skills as a comma-joined list, or "None selected". */
function tickedSkills(data: SkillAssessmentDomain): string {
  const ticked = data.skillsLabels.filter((_, i) => data.skills[i]);
  return ticked.length > 0 ? ticked.join(", ") : "None selected";
}

export function renderSkillAssessmentGuideNotification(
  data: SkillAssessmentDomain,
  meta: EmailMeta,
): RenderedEmail {
  const subject = `New skill assessment — ${data.name}`;

  const text =
    `A new skill assessment was submitted.\n\n` +
    textRow("Name", data.name) +
    textRow("Email", data.email) +
    textRow("Ability", data.ability) +
    textRow("Years of experience", data.yearsExperience) +
    textRow("Avalanche training", data.avalancheTraining) +
    textRow("Comfortable daily elevation gain", data.maxElevation) +
    textRow("Fitness", data.fitness) +
    textRow("Technical skills", tickedSkills(data)) +
    textRow("Notes", data.notes) +
    textRow("Submitted", meta.submittedAt) +
    `\nReply directly to this email to respond to ${data.name}.\n`;

  const html = renderLayout(
    subject,
    `<p style="margin:0 0 16px;">A new skill assessment was submitted.</p>` +
      htmlRow("Name", data.name) +
      htmlRow("Email", data.email) +
      htmlRow("Ability", data.ability) +
      htmlRow("Years of experience", data.yearsExperience) +
      htmlRow("Avalanche training", data.avalancheTraining) +
      htmlRow("Comfortable daily elevation gain", data.maxElevation) +
      htmlRow("Fitness", data.fitness) +
      htmlRow("Technical skills", tickedSkills(data)) +
      htmlRow("Notes", data.notes) +
      htmlRow("Submitted", meta.submittedAt) +
      `<p style="margin:16px 0 0;color:#8a7f6a;font-size:13px;">Reply directly to this email to respond to ${escapeHtml(data.name)}.</p>`,
  );

  return { subject, text, html };
}

export function renderSkillAssessmentUserConfirmation(
  data: SkillAssessmentDomain,
  meta: EmailMeta,
): RenderedEmail {
  const subject = "We've received your skill assessment";

  const text =
    `Hello ${data.name},\n\n` +
    `Thank you for completing the skill assessment. It helps match you to the right expedition and prepare properly.\n\n` +
    `Here is what you sent us:\n\n` +
    textRow("Ability", data.ability) +
    textRow("Years of experience", data.yearsExperience) +
    textRow("Avalanche training", data.avalancheTraining) +
    textRow("Technical skills", tickedSkills(data)) +
    textRow("Submitted", meta.submittedAt) +
    `\nIf anything above isn't right, just reply to this email.\n`;

  const html = renderLayout(
    subject,
    `<p style="margin:0 0 16px;">Hello ${escapeHtml(data.name)},</p>` +
      `<p style="margin:0 0 16px;">Thank you for completing the skill assessment. It helps match you to the right expedition and prepare properly.</p>` +
      `<p style="margin:0 0 8px;">Here is what you sent us:</p>` +
      htmlRow("Ability", data.ability) +
      htmlRow("Years of experience", data.yearsExperience) +
      htmlRow("Avalanche training", data.avalancheTraining) +
      htmlRow("Technical skills", tickedSkills(data)) +
      htmlRow("Submitted", meta.submittedAt) +
      `<p style="margin:16px 0 0;color:#8a7f6a;font-size:13px;">If anything above isn't right, just reply to this email.</p>`,
  );

  return { subject, text, html };
}

export interface SkillAssessmentEmails {
  guide: EmailMessage;
  user: EmailMessage;
}

export function buildSkillAssessmentEmails(
  data: SkillAssessmentDomain,
  meta: EmailMeta,
  env: Pick<Env, "MAIL_FROM" | "GUIDE_EMAIL">,
): SkillAssessmentEmails {
  const guideNotification = renderSkillAssessmentGuideNotification(data, meta);
  const userConfirmation = renderSkillAssessmentUserConfirmation(data, meta);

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
