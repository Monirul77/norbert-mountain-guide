/*
 * Enum option lists mirrored verbatim from the frontend's form pages. These
 * are duplicated rather than shared across a package boundary because the
 * frontend is a separate, statically-exported Next.js app with no shared
 * build step — but every list here must stay byte-for-byte identical to its
 * source, en-dashes ("–", U+2013) included, or a legitimate selection will
 * fail validation.
 *
 * Sources:
 *   frontend/src/app/register/page.tsx
 *   frontend/src/app/feedback/page.tsx
 *   frontend/src/app/skill-assessment/page.tsx
 */

// --- register/page.tsx -----------------------------------------------------
export const GROUP_SIZE_OPTIONS = ["Just me", "2 people", "3–4 people", "5 or more"] as const;

export const EXPERIENCE_LEVEL_OPTIONS = [
  "New to the mountains",
  "Some experience",
  "Experienced",
  "Very experienced",
] as const;

// --- feedback/page.tsx -------------------------------------------------------
export const RATING_OPTIONS = ["Excellent", "Very good", "Good", "Fair", "Poor"] as const;

export const RECOMMEND_OPTIONS = ["Yes, definitely", "Probably", "Not sure", "No"] as const;

// --- skill-assessment/page.tsx ----------------------------------------------
export const ABILITY_OPTIONS = ["Beginner", "Intermediate", "Advanced", "Expert"] as const;

export const YEARS_EXPERIENCE_OPTIONS = [
  "Less than 1 year",
  "1–3 years",
  "3–5 years",
  "5–10 years",
  "10+ years",
] as const;

export const AVALANCHE_TRAINING_OPTIONS = [
  "None",
  "AST 1 / equivalent",
  "AST 2 / equivalent",
  "Professional",
] as const;

export const MAX_ELEVATION_OPTIONS = [
  "Up to 500 m",
  "500–1000 m",
  "1000–1500 m",
  "1500 m or more",
] as const;

export const FITNESS_OPTIONS = ["Building up", "Moderate", "Good", "Very good"] as const;

/**
 * The five technical-skill checkbox labels, in the fixed order the frontend
 * renders them (`skill-0` through `skill-4`). This is the fallback snapshot
 * used when a submission doesn't carry its own (the frontend is expected to
 * send one once Phase 7 wires the form up) — see
 * `skillAssessment.schema.ts`.
 */
export const TECHNICAL_SKILL_LABELS = [
  "Comfortable using crampons",
  "Ice axe self-arrest",
  "Roped glacier travel",
  "Ski touring / skinning uphill",
  "Reading avalanche terrain",
] as const;

/**
 * The waiver's five acknowledgement statements, in the fixed order the
 * frontend renders them (`ack-0` through `ack-4`). See
 * `waiver.schema.ts` for the same fallback-snapshot reasoning.
 *
 * Append only. Each index is the legal meaning of a stored `ack-N`, and a
 * signed record keeps its own snapshot of these texts, so reordering would
 * silently change what an existing waiver appears to say.
 */
export const WAIVER_ACKNOWLEDGEMENT_TEXTS = [
  "I understand that mountaineering and ski touring carry inherent risks, including injury.",
  "I agree to follow the guide's instructions and decisions at all times.",
  "I confirm I hold valid travel and mountain-rescue insurance for the trip.",
  "I have declared any relevant medical conditions above.",
  "I acknowledge the principle of INDIVIDUAL RESPONSIBILITY when being in the mountains and I will comply accordingly.",
] as const;
