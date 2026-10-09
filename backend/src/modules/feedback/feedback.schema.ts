/*
 * Feedback form — wire schema and domain mapping.
 * Field set mirrors frontend/src/app/feedback/page.tsx exactly. Unlike the
 * other forms, neither `name` nor `email` is marked required there.
 */
import { z } from "zod";

import { checkboxField, flexibleOption, optionalEmail, optionalText } from "../../lib/normalize.js";
import { RATING_OPTIONS, RECOMMEND_OPTIONS } from "../../lib/formOptions.js";
import { validationErrorFromZod } from "../../lib/errors.js";

export const feedbackWireSchema = z
  .object({
    name: optionalText(120),
    email: optionalEmail(),
    // Flexible, not a closed enum: built from frontend/src/data/expeditions.ts
    // plus the "General feedback" fallback option.
    expedition: flexibleOption(120),
    rating: z.enum(RATING_OPTIONS).optional(),
    positives: optionalText(4000),
    improvements: optionalText(4000),
    recommend: z.enum(RECOMMEND_OPTIONS).optional(),
    testimonial: checkboxField,

    website: z.string().max(200).optional(),
    _t: z.string().optional(),
  })
  .strict();

export type FeedbackWire = z.infer<typeof feedbackWireSchema>;

export interface FeedbackDomain {
  name?: string;
  email?: string;
  expedition?: string;
  rating?: string;
  positives?: string;
  improvements?: string;
  recommend?: string;
  testimonialConsent: boolean;
}

export function toFeedbackDomain(wire: FeedbackWire): FeedbackDomain {
  return {
    name: wire.name,
    email: wire.email,
    expedition: wire.expedition,
    rating: wire.rating,
    positives: wire.positives,
    improvements: wire.improvements,
    recommend: wire.recommend,
    testimonialConsent: wire.testimonial,
  };
}

export function parseFeedback(data: unknown): FeedbackDomain {
  const result = feedbackWireSchema.safeParse(data);
  if (!result.success) throw validationErrorFromZod(result.error);
  return toFeedbackDomain(result.data);
}
