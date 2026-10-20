/*
 * Waiver (acknowledgement of risk) form — wire schema and domain mapping.
 * Field set mirrors frontend/src/app/waiver/page.tsx exactly.
 *
 * `waiverWireSchema` only validates SHAPE. The cross-field business rules
 * that belong to the waiver's legal meaning — every acknowledgement must be
 * ticked, and the typed signature must match the participant's name — are
 * `validateWaiverBusinessRules` below, kept separate from shape validation so
 * the two kinds of failure stay easy to reason about independently. Both
 * still report through the same `fieldErrors`-by-wire-name contract as every
 * other form.
 *
 * The medical-notes field is carried through in plaintext here (encryption at
 * rest happens in `waiver.service.ts`, immediately after this module hands
 * back the domain object — nothing holds it in plaintext any longer than it
 * has to) and must never be logged — see `src/lib/logging.ts` — and
 * `src/app.ts` already strips every route's request body out of Fastify's own
 * access logs by construction.
 */
import { z } from "zod";

import type { FieldErrors } from "../../lib/errors.js";
import {
  checkboxField,
  collectIndexed,
  optionalDateString,
  optionalText,
  requiredText,
} from "../../lib/normalize.js";
import { WAIVER_ACKNOWLEDGEMENT_TEXTS } from "../../lib/formOptions.js";
import { validationErrorFromZod } from "../../lib/errors.js";

/** The frontend renders exactly five acknowledgement checkboxes, `ack-0`..`ack-4`. */
const ACKNOWLEDGEMENT_COUNT = WAIVER_ACKNOWLEDGEMENT_TEXTS.length;

export const waiverWireSchema = z
  .object({
    name: requiredText(1, 160),
    dob: optionalDateString(),
    "ec-name": requiredText(1, 120),
    "ec-phone": requiredText(1, 40),
    // Health data. Capped generously but finitely: this is a form field, not
    // a file upload.
    medical: optionalText(5000),

    "ack-0": checkboxField,
    "ack-1": checkboxField,
    "ack-2": checkboxField,
    "ack-3": checkboxField,
    "ack-4": checkboxField,

    signature: requiredText(1, 160),
    date: optionalDateString(),

    website: z.string().max(200).optional(),
    _t: z.string().optional(),
  })
  .strict();

export type WaiverWire = z.infer<typeof waiverWireSchema>;

export interface WaiverDomain {
  participantName: string;
  dateOfBirth?: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  /** Plaintext for now. Phase 5 encrypts this before it ever reaches the database. */
  medical?: string;
  acknowledgements: boolean[];
  /** The exact wording consented to, snapshotted at submission time — see module docblock. */
  acknowledgementTexts: string[];
  signatureTyped: string;
  signedOn?: string;
}

export function toWaiverDomain(wire: WaiverWire): WaiverDomain {
  return {
    participantName: wire.name,
    dateOfBirth: wire.dob,
    emergencyContactName: wire["ec-name"],
    emergencyContactPhone: wire["ec-phone"],
    medical: wire.medical,
    acknowledgements: collectIndexed(wire, "ack", ACKNOWLEDGEMENT_COUNT),
    acknowledgementTexts: [...WAIVER_ACKNOWLEDGEMENT_TEXTS],
    signatureTyped: wire.signature,
    signedOn: wire.date,
  };
}

export function parseWaiver(data: unknown): WaiverDomain {
  const result = waiverWireSchema.safeParse(data);
  if (!result.success) throw validationErrorFromZod(result.error);
  return toWaiverDomain(result.data);
}

/** Collapses whitespace and case so "Anna  Berger" and "anna berger" compare equal. */
function normalizeNameForComparison(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

/**
 * The waiver's legal business rules, checked after shape validation succeeds:
 * every acknowledgement must be ticked, and the typed signature must match
 * the participant's name. Returns an empty object when everything is valid;
 * the route throws `AppError.validation(fieldErrors)` when it isn't.
 *
 * Errors are reported under the exact wire names (`ack-0`..`ack-4`,
 * `signature`) for the same reason every other form's are: so the submitting
 * page can map a field error straight back onto the input by its `id`.
 */
export function validateWaiverBusinessRules(wire: WaiverWire): FieldErrors {
  const fieldErrors: FieldErrors = {};

  WAIVER_ACKNOWLEDGEMENT_TEXTS.forEach((_, i) => {
    const key = `ack-${i}` as keyof WaiverWire;
    if (wire[key] !== true) {
      fieldErrors[`ack-${i}`] = [
        "You must accept this acknowledgement before the waiver can be signed.",
      ];
    }
  });

  if (normalizeNameForComparison(wire.signature) !== normalizeNameForComparison(wire.name)) {
    fieldErrors.signature = ["Your typed signature must match your full name exactly."];
  }

  return fieldErrors;
}
