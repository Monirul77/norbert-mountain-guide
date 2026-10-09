/*
 * Honeypot and submission-timing spam signals.
 *
 * These are deliberately NOT part of Zod validation: a spam hit must not
 * surface as a 422 that teaches a bot which field to fix. Instead each form's
 * wire schema accepts these fields loosely (see formFields.ts), and the route
 * handler calls `isSpamSubmission` once validation succeeds, discarding the
 * submission with an ordinary-looking success response when it trips.
 */

/** Below this, a human could not plausibly have read the form and filled it in. */
export const MIN_FORM_FILL_MS = 2500;

export interface HoneypotFields {
  /** A hidden input real users never see or fill in. Any non-blank value is a bot. */
  website?: string;
  /** Client-set render timestamp (ms since epoch, as a string) echoed back on submit. */
  _t?: string;
}

export interface SpamCheckOptions {
  /** Injectable for tests. Defaults to the real clock. */
  now?: () => number;
  minFillMs?: number;
}

export type SpamReason = "honeypot_filled" | "submitted_too_fast" | "missing_timestamp";

export interface SpamCheckResult {
  isSpam: boolean;
  reason?: SpamReason;
}

/**
 * Parses the client-supplied render timestamp. Returns undefined for
 * anything that isn't a plausible positive integer, so a malformed or absent
 * value never throws — it just can't be used as a timing signal.
 */
function parseTimestamp(raw: string | undefined): number | undefined {
  if (raw === undefined) return undefined;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

/**
 * Evaluates the honeypot and timing signals for a single submission.
 *
 * The honeypot is checked first and independently of timing: a filled
 * honeypot is conclusive regardless of how long the form was open. Missing
 * or unparsable timestamps are NOT treated as spam on their own — a future
 * API client that omits `_t` entirely should not be auto-rejected — but an
 * out-of-range timestamp (including one in the future, which only clock skew
 * or tampering would produce) is treated the same as "too fast", since
 * neither case lets us trust the elapsed time.
 */
export function checkForSpam(
  fields: HoneypotFields,
  options: SpamCheckOptions = {},
): SpamCheckResult {
  if (fields.website !== undefined && fields.website.trim().length > 0) {
    return { isSpam: true, reason: "honeypot_filled" };
  }

  const renderedAt = parseTimestamp(fields._t);
  if (renderedAt === undefined) {
    return { isSpam: false };
  }

  const now = (options.now ?? Date.now)();
  const elapsedMs = now - renderedAt;
  const minFillMs = options.minFillMs ?? MIN_FORM_FILL_MS;

  if (elapsedMs < minFillMs) {
    return { isSpam: true, reason: "submitted_too_fast" };
  }

  return { isSpam: false };
}
