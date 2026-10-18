/*
 * Logging safety helper for form submission bodies.
 *
 * `src/app.ts` already strips the request body out of Fastify's own access
 * logs entirely (its `req` serializer only ever returns method/url/remoteAddress),
 * so nothing is logged there by construction. This module exists for the
 * handlers that will be added in Phase 4–5, which legitimately want to log a
 * short "submission received" event *with* the field data for operability —
 * and must do so without ever including the waiver's medical notes, which are
 * special-category health data under GDPR.
 *
 * This is a second, independent layer, not a replacement for the request
 * serializer: either one failing to redact the field should not be the only
 * thing standing between `medical` and the log stream.
 */

/**
 * Field names that must never appear in a log line, matched case-insensitively
 * against the wire field name.
 *
 * `medical` is the waiver's free-text health notes. The three credential names
 * are the admin portal's: `password` is the plaintext a login body carries,
 * and `token` / `sessionToken` are bearer credentials that stay valid for the
 * life of the session — a log line containing one is as good as the cookie.
 *
 * Kept in step with `REDACTED_PATHS` in src/app.ts, which covers the same
 * names at the Pino level. Neither list is meant to be the only one working.
 */
const SENSITIVE_FIELD_NAMES = new Set(["medical", "password", "token", "sessiontoken"]);

const REDACTED_PLACEHOLDER = "[redacted]";

/**
 * Returns a shallow copy of a submitted form body with sensitive fields
 * replaced by a placeholder. Safe to pass straight to a logger call.
 */
export function redactSensitiveFields<T extends Record<string, unknown>>(
  body: T,
): Record<string, unknown> {
  const safe: Record<string, unknown> = { ...body };

  for (const key of Object.keys(safe)) {
    if (SENSITIVE_FIELD_NAMES.has(key.toLowerCase())) {
      safe[key] = REDACTED_PLACEHOLDER;
    }
  }

  return safe;
}
