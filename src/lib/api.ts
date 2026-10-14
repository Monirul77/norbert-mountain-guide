/*
 * Thin client for the Fastify backend's `/api/v1/*` form endpoints.
 * The site is a static export (`output: "export"` in next.config.ts), so
 * there is no server-side code here — every call runs in the browser.
 */

// Inlined at build time by Next.js. Falls back to the local dev backend so
// `npm run dev` works with zero configuration; never a production URL.
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "https://norbert-mountain-guide-backend-88zn.onrender.com";
// const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "https://localhost:4000";

/** Matches the backend's error envelope shape (see backend/src/lib/errors.ts). */
export type FieldErrors = Record<string, string[]>;

/**
 * The two messages this module produces itself, translated by the caller.
 *
 * Messages that come back INSIDE an envelope are the backend's own wording and
 * are passed through untouched — the API answers in one language today, so a
 * German visitor can still see an English validation message.
 */
export interface ApiMessages {
  networkError: string;
  invalidResponse: string;
}

export interface ApiSuccessData {
  id: string;
  submittedAt: string;
  message: string;
}

export class ApiError extends Error {
  readonly code: string;
  readonly fieldErrors?: FieldErrors;

  constructor(message: string, code: string, fieldErrors?: FieldErrors) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

interface SuccessEnvelope {
  ok: true;
  data: ApiSuccessData;
}

interface ErrorEnvelope {
  ok: false;
  error: { code: string; message: string; fieldErrors?: FieldErrors };
  requestId?: string;
}

function isSuccessEnvelope(body: unknown): body is SuccessEnvelope {
  return (
    typeof body === "object" &&
    body !== null &&
    (body as { ok?: unknown }).ok === true &&
    typeof (body as { data?: unknown }).data === "object"
  );
}

function isErrorEnvelope(body: unknown): body is ErrorEnvelope {
  return (
    typeof body === "object" &&
    body !== null &&
    (body as { ok?: unknown }).ok === false &&
    typeof (body as { error?: unknown }).error === "object"
  );
}

/**
 * POSTs a form's JSON payload to the backend and returns the success data.
 * Throws `ApiError` for both a well-formed error envelope and a network
 * failure, so callers only ever need to catch one error type.
 */
export async function postForm(
  path: string,
  payload: Record<string, unknown>,
  messages: ApiMessages,
): Promise<ApiSuccessData> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new ApiError(messages.networkError, "NETWORK_ERROR");
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new ApiError(messages.invalidResponse, "INVALID_RESPONSE");
  }

  if (isSuccessEnvelope(body)) {
    return body.data;
  }
  if (isErrorEnvelope(body)) {
    throw new ApiError(body.error.message, body.error.code, body.error.fieldErrors);
  }
  throw new ApiError(messages.invalidResponse, "INVALID_RESPONSE");
}
