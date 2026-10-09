/*
 * Registration (booking enquiry) form — wire schema and domain mapping.
 * Field set mirrors frontend/src/app/register/page.tsx exactly.
 */
import { z } from "zod";

import {
  checkboxField,
  flexibleOption,
  optionalText,
  requiredEmail,
  requiredText,
} from "../../lib/normalize.js";
import { EXPERIENCE_LEVEL_OPTIONS, GROUP_SIZE_OPTIONS } from "../../lib/formOptions.js";
import { validationErrorFromZod } from "../../lib/errors.js";

export const registrationWireSchema = z
  .object({
    name: requiredText(1, 120),
    email: requiredEmail(),
    phone: optionalText(40),
    // Flexible, not a closed enum: built from frontend/src/data/expeditions.ts
    // plus the "Undecided / need advice" fallback option.
    expedition: flexibleOption(120),
    dates: optionalText(200),
    group: z.enum(GROUP_SIZE_OPTIONS).optional(),
    experience: z.enum(EXPERIENCE_LEVEL_OPTIONS).optional(),
    message: optionalText(4000),
    consent: checkboxField,

    // Honeypot / timing — see src/lib/honeypot.ts. Loosely typed on purpose:
    // a spam hit must never surface as a validation error.
    website: z.string().max(200).optional(),
    _t: z.string().optional(),
  })
  .strict();

export type RegistrationWire = z.infer<typeof registrationWireSchema>;

export interface RegistrationDomain {
  name: string;
  email: string;
  phone?: string;
  expedition?: string;
  preferredDates?: string;
  groupSize?: string;
  experienceLevel?: string;
  message?: string;
  contactConsent: boolean;
}

export function toRegistrationDomain(wire: RegistrationWire): RegistrationDomain {
  return {
    name: wire.name,
    email: wire.email,
    phone: wire.phone,
    expedition: wire.expedition,
    preferredDates: wire.dates,
    groupSize: wire.group,
    experienceLevel: wire.experience,
    message: wire.message,
    contactConsent: wire.consent,
  };
}

/** Validates a raw request body and returns the domain shape, or throws an AppError(422). */
export function parseRegistration(data: unknown): RegistrationDomain {
  const result = registrationWireSchema.safeParse(data);
  if (!result.success) throw validationErrorFromZod(result.error);
  return toRegistrationDomain(result.data);
}
