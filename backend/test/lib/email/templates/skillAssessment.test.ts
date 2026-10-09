import { describe, expect, it } from "vitest";

import {
  buildSkillAssessmentEmails,
  renderSkillAssessmentGuideNotification,
} from "../../../../src/lib/email/templates/skillAssessment.js";
import type { SkillAssessmentDomain } from "../../../../src/modules/skillAssessment/skillAssessment.schema.js";

const domain: SkillAssessmentDomain = {
  name: "Anna Berger",
  email: "anna@example.at",
  ability: "Intermediate",
  yearsExperience: "3–5 years",
  avalancheTraining: "AST 1 / equivalent",
  maxElevation: "1000–1500 m",
  fitness: "Good",
  skills: [true, false, true, false, true],
  skillsLabels: [
    "Comfortable using crampons",
    "Ice axe self-arrest",
    "Roped glacier travel",
    "Ski touring / skinning uphill",
    "Reading avalanche terrain",
  ],
  notes: "Recently did the Tour du Mont Blanc.",
};

const meta = { submittedAt: "2026-10-09T10:00:00.000Z" };
const env = { MAIL_FROM: "Norbert Mountain Guide <no-reply@localhost>", GUIDE_EMAIL: "guide@localhost" };

describe("skill assessment — guide notification", () => {
  it("lists only the ticked skills, in order", () => {
    const { text } = renderSkillAssessmentGuideNotification(domain, meta);
    expect(text).toContain("Comfortable using crampons, Roped glacier travel, Reading avalanche terrain");
    expect(text).not.toContain("Ice axe self-arrest");
  });

  it("reports 'None selected' when no skill box was ticked", () => {
    const { text } = renderSkillAssessmentGuideNotification(
      { ...domain, skills: [false, false, false, false, false] },
      meta,
    );
    expect(text).toContain("None selected");
  });

  it("includes en-dash option values unmangled", () => {
    const { text, html } = renderSkillAssessmentGuideNotification(domain, meta);
    expect(text).toContain("3–5 years");
    expect(html).toContain("1000–1500 m");
  });
});

describe("buildSkillAssessmentEmails", () => {
  it("always produces both a guide and a user message — both fields are required on this form", () => {
    const { guide, user } = buildSkillAssessmentEmails(domain, meta, env);
    expect(guide.to).toBe(env.GUIDE_EMAIL);
    expect(guide.replyTo).toBe(domain.email);
    expect(user.to).toBe(domain.email);
    expect(user.replyTo).toBe(env.GUIDE_EMAIL);
  });
});
