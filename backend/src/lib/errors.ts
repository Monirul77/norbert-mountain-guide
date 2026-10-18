/*
 * Shared API error type and the envelope every error response uses:
 *   { ok: false, error: { code, message, fieldErrors? }, requestId }
 *
 * `fieldErrors`, when present, is keyed by the WIRE field name exactly as the
 * frontend submitted it (e.g. "ec-name", "ack-2") so a form page can do
 * `fieldErrors[id]` directly against the same `id` it used as the field name.
 */
import type { z } from "zod";

export type ErrorCode =
  | "VALIDATION_ERROR"
  | "BAD_REQUEST"
  // Admin portal. UNAUTHORIZED means "no usable session" (and is also what a
  // wrong password returns, deliberately flat and identical for an unknown
  // username); FORBIDDEN means the session was fine but the request failed a
  // cross-site check.
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "PAYLOAD_TOO_LARGE"
  | "RATE_LIMITED"
  | "INTERNAL_ERROR"
  // Chat: the feature is deliberately switched off (CHAT_ENABLED=false), or
  // the upstream model provider failed. Both are transient from the caller's
  // point of view and the widget renders them as a retryable notice.
  | "SERVICE_UNAVAILABLE"
  | "UPSTREAM_ERROR";

export type FieldErrors = Record<string, string[]>;

export interface ErrorEnvelope {
  ok: false;
  error: {
    code: ErrorCode;
    message: string;
    fieldErrors?: FieldErrors;
  };
  requestId: string;
}

export function buildErrorEnvelope(
  requestId: string,
  code: ErrorCode,
  message: string,
  fieldErrors?: FieldErrors,
): ErrorEnvelope {
  return {
    ok: false,
    error: {
      code,
      message,
      ...(fieldErrors && Object.keys(fieldErrors).length > 0 ? { fieldErrors } : {}),
    },
    requestId,
  };
}

/** Thrown by form validation / submission logic; Fastify's error handler renders it. */
export class AppError extends Error {
  readonly statusCode: number;
  readonly code: ErrorCode;
  readonly fieldErrors?: FieldErrors;

  constructor(
    statusCode: number,
    code: ErrorCode,
    message: string,
    fieldErrors?: FieldErrors,
    /**
     * The underlying failure, for the logs only. `message` above is what the
     * visitor sees; `cause` is where an upstream provider's raw error goes so
     * it is diagnosable without ever being returned in the response.
     */
    options?: { cause?: unknown },
  ) {
    super(message, options);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }

  static validation(fieldErrors: FieldErrors, message = "Some fields need attention."): AppError {
    return new AppError(422, "VALIDATION_ERROR", message, fieldErrors);
  }

  static badRequest(message: string): AppError {
    return new AppError(400, "BAD_REQUEST", message);
  }
}

/**
 * Flattens a ZodError into `{ wireFieldName: [messages] }`.
 *
 * Every wire schema in `src/modules/*` is a flat, single-level object (no
 * nested objects or arrays), so each issue's `path` is exactly one segment
 * long and that segment IS the wire field name — `path.join(".")` for a
 * single-segment path is just the segment itself, hyphens and all (e.g.
 * `["ec-name"]` -> `"ec-name"`). An issue with an empty path (a whole-object
 * failure, such as an unrecognized key) is filed under `_form` rather than
 * silently dropped.
 */
export function zodErrorToFieldErrors(error: z.ZodError): FieldErrors {
  const fieldErrors: FieldErrors = {};

  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_form";
    (fieldErrors[key] ??= []).push(issue.message);
  }

  return fieldErrors;
}

/** Builds the 422 AppError for a failed wire-schema parse. */
export function validationErrorFromZod(error: z.ZodError): AppError {
  return AppError.validation(zodErrorToFieldErrors(error));
}
