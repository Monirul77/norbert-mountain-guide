/*
 * Wire-to-domain normalization helpers shared by every form schema.
 *
 * The frontend's form controls use the DOM `id` as the submitted field name
 * (see frontend/src/components/forms/Fields.tsx), so the wire contract is
 * exactly the DOM ids: hyphenated names like `ec-name`, and indexed names
 * like `ack-0`..`ack-4` for a fixed-length list of checkboxes. We keep that
 * contract on the wire — renaming it would touch markup and risk breaking
 * `htmlFor`/`id` pairs — and normalize only at the boundary, after
 * validation, into the camelCase domain shape the database expects.
 */
import { z } from "zod";

/**
 * A checkbox field that can never fail validation. A native checkbox that is
 * left unticked is simply absent from the submitted data (a browser's
 * `FormData` omits unchecked boxes entirely), so "missing" must mean `false`,
 * not a validation error. Also tolerant of the string spellings a plain
 * HTML form POST or a hand-built JSON client might send.
 */
export const checkboxField = z.preprocess((value) => {
  if (value === undefined || value === null) return false;
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    return normalized === "true" || normalized === "on" || normalized === "1";
  }
  return Boolean(value);
}, z.boolean());

/**
 * Collects a fixed-length run of indexed wire fields (`${prefix}-0` through
 * `${prefix}-(count-1)`) into a positional boolean array. Used for the
 * waiver's `ack-0..4` acknowledgements and the skill assessment's
 * `skill-0..4` technical-skill checkboxes.
 *
 * The frontend renders these in a fixed, known order (see the `.map` calls in
 * `frontend/src/app/waiver/page.tsx` and `frontend/src/app/skill-assessment/page.tsx`),
 * so position is meaningful and must be preserved exactly — this does not
 * sort or otherwise reorder the result.
 */
export function collectIndexed<T extends Record<string, unknown>>(
  wire: T,
  prefix: string,
  count: number,
): boolean[] {
  return Array.from({ length: count }, (_, i) => Boolean(wire[`${prefix}-${i}`]));
}

/**
 * Optional free text: trims whitespace, caps length, and treats a blank
 * result as absent (`undefined`) rather than an empty string — these are
 * fields the frontend never marks as required, and "left blank" and "not
 * sent at all" should mean the same thing downstream (e.g. the waiver's
 * `medical` field, whose placeholder literally says "leave blank if none
 * apply").
 */
export function optionalText(maxLength: number) {
  return z.preprocess(trimToUndefinedIfBlank, z.string().max(maxLength).optional());
}

/** Required free text, trimmed, with a minimum and maximum length. */
export function requiredText(minLength: number, maxLength: number) {
  return z.string().trim().min(minLength).max(maxLength);
}

/**
 * A flexible single-line value: validated for shape (trimmed, length-capped)
 * but not against a closed enum. Used for `expedition`, where the frontend
 * builds its option list from `frontend/src/data/expeditions.ts` — adding a
 * new expedition there must never require a matching backend deploy just to
 * stop this field 422ing.
 */
export function flexibleOption(maxLength = 120) {
  return z.string().trim().max(maxLength).optional();
}

/** Trims a string and turns a blank result into `undefined`, before any further check. */
function trimToUndefinedIfBlank(value: unknown): unknown {
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}

/** Required email: trimmed, must be present and well-formed. */
export function requiredEmail() {
  return z.preprocess(trimToUndefinedIfBlank, z.email());
}

/**
 * Optional email: a blank string (an optional field left empty) is treated as
 * absent rather than an invalid email — the feedback form's `email` field has
 * no `required` mark, and an empty input should not 422.
 */
export function optionalEmail() {
  return z.preprocess(trimToUndefinedIfBlank, z.email().optional());
}

/**
 * A `type="date"` input's value: either absent/blank, or an ISO calendar date
 * (`YYYY-MM-DD`), exactly what a browser's native date picker submits.
 */
export function optionalDateString() {
  return z.preprocess(
    trimToUndefinedIfBlank,
    z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected a date in YYYY-MM-DD format.")
      .optional(),
  );
}
