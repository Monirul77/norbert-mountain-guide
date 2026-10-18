/*
 * Small helpers shared by the three near-identical form routes
 * (registration, feedback, skill assessment). Kept deliberately thin rather
 * than a generic "submission framework" — each route stays a short, readable,
 * explicit sequence: validate -> spam-check -> persist -> email -> respond.
 */
import type { FastifyRequest } from "fastify";

import type { EmailOutcome } from "./email/index.js";

/** A request can in rare cases repeat a header; only the first value is meaningful here. */
export function getUserAgent(request: FastifyRequest): string | undefined {
  const value = request.headers["user-agent"];
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Collapses the outcome of sending one or more transactional emails into a
 * single human-readable string for the submission row's `email_error` column,
 * or `null` when everything sent (or was intentionally skipped — see
 * `transports/disabled.ts`). Deliberately just the transport's own error
 * message plus which email it was for — never any field data.
 *
 * A skipped send is excluded here on purpose: `EMAIL_TRANSPORT=disabled`
 * turning email off is a deliberate configuration choice, not an SMTP
 * failure, so it must never populate `email_error` the way a real delivery
 * problem would.
 */
export function summarizeEmailFailures(outcomes: EmailOutcome[]): string | null {
  const failures = outcomes.filter((outcome) => !outcome.ok && !outcome.skipped);
  if (failures.length === 0) return null;
  return failures.map((failure) => `${failure.subject}: ${failure.error}`).join(" | ");
}

/** The `{ ok: true, data: {...} } ` success envelope every form endpoint returns on 201. */
export function successEnvelope(id: string, submittedAt: string, message: string) {
  return { ok: true as const, data: { id, submittedAt, message } };
}

/**
 * The generic `{ ok: true, data }` envelope, for responses that are not a
 * form submission. `successEnvelope` above is the form-specific shape the
 * four public POST routes return and the frontend's `postForm` parses; this
 * one carries whatever the admin read endpoints have to say.
 */
export function okEnvelope<T>(data: T): { ok: true; data: T } {
  return { ok: true as const, data };
}
