import { describe, expect, it } from "vitest";

import { TECHNICAL_SKILL_LABELS } from "../../src/lib/formOptions.js";
import {
  parseSkillAssessment,
  skillAssessmentWireSchema,
} from "../../src/modules/skillAssessment/skillAssessment.schema.js";

const validBody = {
  name: "Anna Berger",
  email: "anna@example.at",
  ability: "Intermediate",
  years: "3–5 years",
  avalanche: "AST 1 / equivalent",
  elevation: "1000–1500 m",
  fitness: "Good",
  "skill-0": true,
  "skill-1": false,
  "skill-2": true,
  "skill-3": false,
  "skill-4": true,
  notes: "Recently did the Tour du Mont Blanc.",
};

describe("skillAssessmentWireSchema — valid", () => {
  it("accepts a fully filled-in submission", () => {
    expect(skillAssessmentWireSchema.safeParse(validBody).success).toBe(true);
  });

  it("accepts the minimum: just the two required fields, all boxes unticked", () => {
    const result = skillAssessmentWireSchema.safeParse({ name: "Anna", email: "anna@example.at" });
    expect(result.success).toBe(true);
    if (result.success) {
      const data = result.data as unknown as Record<string, unknown>;
      for (let i = 0; i < 5; i++) {
        expect(data[`skill-${i}`]).toBe(false);
      }
    }
  });

  it("accepts every years-experience option, en-dash included", () => {
    for (const years of ["Less than 1 year", "1–3 years", "3–5 years", "5–10 years", "10+ years"]) {
      expect(skillAssessmentWireSchema.safeParse({ ...validBody, years }).success).toBe(true);
    }
  });
});

describe("skillAssessmentWireSchema — invalid", () => {
  it("rejects a missing name or email", () => {
    expect(skillAssessmentWireSchema.safeParse({ email: "anna@example.at" }).success).toBe(false);
    expect(skillAssessmentWireSchema.safeParse({ name: "Anna" }).success).toBe(false);
  });

  it("rejects an ability outside the closed enum", () => {
    expect(
      skillAssessmentWireSchema.safeParse({ ...validBody, ability: "Superhuman" }).success,
    ).toBe(false);
  });

  it("rejects an avalanche-training value outside the closed enum", () => {
    expect(
      skillAssessmentWireSchema.safeParse({ ...validBody, avalanche: "AST 3" }).success,
    ).toBe(false);
  });
});

describe("parseSkillAssessment — domain mapping", () => {
  it("collects the five skill checkboxes into a positional array", () => {
    const domain = parseSkillAssessment(validBody);
    expect(domain.skills).toEqual([true, false, true, false, true]);
  });

  it("snapshots the current skill labels alongside the checkbox values", () => {
    const domain = parseSkillAssessment(validBody);
    expect(domain.skillsLabels).toEqual([...TECHNICAL_SKILL_LABELS]);
    expect(domain.skillsLabels).toHaveLength(domain.skills.length);
  });

  it("maps years/avalanche/elevation to their camelCase domain names", () => {
    const domain = parseSkillAssessment(validBody);
    expect(domain.yearsExperience).toBe("3–5 years");
    expect(domain.avalancheTraining).toBe("AST 1 / equivalent");
    expect(domain.maxElevation).toBe("1000–1500 m");
  });

  it("reports an invalid indexed checkbox-adjacent enum error under its own wire name", () => {
    expect.assertions(1);
    try {
      parseSkillAssessment({ ...validBody, fitness: "Superb" });
    } catch (error) {
      const appError = error as { fieldErrors?: Record<string, string[]> };
      expect(appError.fieldErrors?.fitness).toBeDefined();
    }
  });
});
