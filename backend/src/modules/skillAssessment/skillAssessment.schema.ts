/*
 * Skill assessment form — wire schema and domain mapping.
 * Field set mirrors frontend/src/app/skill-assessment/page.tsx exactly.
 */
import { z } from "zod";

import { checkboxField, collectIndexed, optionalText, requiredEmail, requiredText } from "../../lib/normalize.js";
import {
  ABILITY_OPTIONS,
  AVALANCHE_TRAINING_OPTIONS,
  FITNESS_OPTIONS,
  MAX_ELEVATION_OPTIONS,
  TECHNICAL_SKILL_LABELS,
  YEARS_EXPERIENCE_OPTIONS,
} from "../../lib/formOptions.js";
import { validationErrorFromZod } from "../../lib/errors.js";

/** The frontend renders exactly five technical-skill checkboxes, `skill-0`..`skill-4`. */
const SKILL_COUNT = TECHNICAL_SKILL_LABELS.length;

export const skillAssessmentWireSchema = z
  .object({
    name: requiredText(1, 120),
    email: requiredEmail(),
    ability: z.enum(ABILITY_OPTIONS).optional(),
    years: z.enum(YEARS_EXPERIENCE_OPTIONS).optional(),
    avalanche: z.enum(AVALANCHE_TRAINING_OPTIONS).optional(),
    elevation: z.enum(MAX_ELEVATION_OPTIONS).optional(),
    fitness: z.enum(FITNESS_OPTIONS).optional(),

    "skill-0": checkboxField,
    "skill-1": checkboxField,
    "skill-2": checkboxField,
    "skill-3": checkboxField,
    "skill-4": checkboxField,

    notes: optionalText(4000),

    website: z.string().max(200).optional(),
    _t: z.string().optional(),
  })
  .strict();

export type SkillAssessmentWire = z.infer<typeof skillAssessmentWireSchema>;

export interface SkillAssessmentDomain {
  name: string;
  email: string;
  ability?: string;
  yearsExperience?: string;
  avalancheTraining?: string;
  maxElevation?: string;
  fitness?: string;
  /** Which of the five technical-skill boxes were ticked, in form order. */
  skills: boolean[];
  /**
   * Snapshot of the skill labels as currently worded. The wire payload only
   * carries booleans (`skill-0`..`skill-4`), not label text, so the server
   * supplies the labels in effect at submission time — without this,
   * rewording a checkbox later would silently change the meaning of every
   * record already on file.
   */
  skillsLabels: string[];
  notes?: string;
}

export function toSkillAssessmentDomain(wire: SkillAssessmentWire): SkillAssessmentDomain {
  return {
    name: wire.name,
    email: wire.email,
    ability: wire.ability,
    yearsExperience: wire.years,
    avalancheTraining: wire.avalanche,
    maxElevation: wire.elevation,
    fitness: wire.fitness,
    skills: collectIndexed(wire, "skill", SKILL_COUNT),
    skillsLabels: [...TECHNICAL_SKILL_LABELS],
    notes: wire.notes,
  };
}

export function parseSkillAssessment(data: unknown): SkillAssessmentDomain {
  const result = skillAssessmentWireSchema.safeParse(data);
  if (!result.success) throw validationErrorFromZod(result.error);
  return toSkillAssessmentDomain(result.data);
}
