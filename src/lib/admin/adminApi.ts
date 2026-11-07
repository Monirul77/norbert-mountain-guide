/*
 * The admin portal's transport.
 *
 * Deliberately does NOT import API_BASE_URL from src/lib/apiBase.ts. Every
 * path here is relative, because the portal is served by the backend itself
 * (see backend/src/modules/admin/admin.static.ts) — so these calls are
 * same-origin, CORS never applies to them, and the session cookie can stay
 * SameSite=Strict. Pointing them at an absolute origin would quietly undo all
 * three.
 *
 * The error type is `ApiError` from src/lib/api.ts, unchanged: there is no
 * reason for the portal to invent a second one.
 */

import { ApiError } from "@/lib/api";

const ADMIN_API = "/api/v1/admin";

/**
 * The header the backend requires on every mutating request. It cannot be set
 * cross-origin without a preflight, and the global CORS policy does not list
 * it — so that preflight fails. Sent on reads too, which costs nothing and
 * means no call site has to remember which kind it is making.
 */
const ADMIN_REQUEST_HEADER = { "X-Admin-Request": "1" } as const;

export const UNAUTHORIZED = "UNAUTHORIZED";

/*
 * One subscriber, set by AuthGate. A 401 can come back from any call on any
 * page — an idle timeout, a password rotation, the operator signing in
 * somewhere else — and every one of them means the same thing: show the login
 * form. Handling it here rather than at each call site means a new call
 * cannot be the one that forgets.
 */
type UnauthorizedHandler = () => void;
let onUnauthorized: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  onUnauthorized = handler;
}

interface ErrorEnvelope {
  ok: false;
  error: { code: string; message: string };
}

function isErrorEnvelope(body: unknown): body is ErrorEnvelope {
  return (
    typeof body === "object" &&
    body !== null &&
    (body as { ok?: unknown }).ok === false &&
    typeof (body as { error?: unknown }).error === "object"
  );
}

interface SuccessEnvelope<T> {
  ok: true;
  data: T;
}

function isSuccessEnvelope<T>(body: unknown): body is SuccessEnvelope<T> {
  return (
    typeof body === "object" && body !== null && (body as { ok?: unknown }).ok === true
  );
}

async function request<T>(
  path: string,
  init: RequestInit & { expectEmpty?: boolean } = {},
): Promise<T> {
  const { expectEmpty, ...rest } = init;

  let response: Response;
  try {
    response = await fetch(`${ADMIN_API}${path}`, {
      ...rest,
      // Same-origin, so this is what sends the session cookie. Never
      // "include": there is no cross-origin case to support, and allowing one
      // would be the first step towards needing CORS credentials.
      credentials: "same-origin",
      headers: { ...ADMIN_REQUEST_HEADER, ...rest.headers },
    });
  } catch {
    throw new ApiError("The server could not be reached.", "NETWORK_ERROR");
  }

  if (response.status === 401) {
    onUnauthorized?.();
    throw new ApiError("Your session has ended. Sign in again.", UNAUTHORIZED);
  }

  if (expectEmpty && response.ok) {
    return undefined as T;
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new ApiError("The server sent a response this portal could not read.", "INVALID_RESPONSE");
  }

  if (isErrorEnvelope(body)) {
    throw new ApiError(body.error.message, body.error.code);
  }
  if (isSuccessEnvelope<T>(body)) {
    return body.data;
  }
  throw new ApiError("The server sent a response this portal could not read.", "INVALID_RESPONSE");
}

/** Query values, with empty ones dropped so they never reach the backend. */
export type QueryParams = Record<string, string | number | undefined>;

function toQueryString(params: QueryParams): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "") continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}

export function adminGet<T>(
  path: string,
  params: QueryParams = {},
  signal?: AbortSignal,
): Promise<T> {
  return request<T>(`${path}${toQueryString(params)}`, {
    method: "GET",
    ...(signal ? { signal } : {}),
  });
}

export function adminPatch<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function adminPost<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function adminDelete<T>(path: string): Promise<T> {
  return request<T>(path, { method: "DELETE" });
}

export interface UploadedContentImage {
  image: string;
  contentType: string;
  size: number;
}

export function adminUploadImage(file: File): Promise<UploadedContentImage> {
  const form = new FormData();
  form.append("image", file);
  return request<UploadedContentImage>("/content/images", {
    method: "POST",
    body: form,
  });
}

/* ------------------------------------------------------------- auth ----- */

export interface AdminSessionData {
  username: string;
  expiresAt: string;
}

export function fetchSession(signal?: AbortSignal): Promise<AdminSessionData> {
  return request<AdminSessionData>("/auth/session", {
    method: "GET",
    ...(signal ? { signal } : {}),
  });
}

export function signIn(username: string, password: string): Promise<void> {
  return request<void>("/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
    expectEmpty: true,
  });
}

export function signOut(): Promise<void> {
  return request<void>("/auth/logout", { method: "POST", expectEmpty: true });
}

/* ------------------------------------------------------------ shapes ---- */

export interface Paged<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface EmailStatus {
  notificationSentAt: string | null;
  autoresponseSentAt: string | null;
  emailError: string | null;
}

export interface Origin {
  submissionIp: string | null;
  userAgent: string | null;
}

export interface RegistrationListItem {
  id: string;
  createdAt: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  expedition: string | null;
  preferredDates: string | null;
  groupSize: string | null;
  experienceLevel: string | null;
  contactConsent: boolean;
  emailStatus: EmailStatus;
}

export interface RegistrationDetail extends RegistrationListItem {
  message: string | null;
  origin: Origin;
}

export interface FeedbackListItem {
  id: string;
  createdAt: string;
  name: string | null;
  email: string | null;
  expedition: string | null;
  rating: string | null;
  recommend: string | null;
  testimonialConsent: boolean;
  published: boolean;
  emailStatus: EmailStatus;
}

export interface FeedbackDetail extends FeedbackListItem {
  positives: string | null;
  improvements: string | null;
  origin: Origin;
}

export interface SkillAssessmentListItem {
  id: string;
  createdAt: string;
  name: string;
  email: string;
  ability: string | null;
  yearsExperience: string | null;
  avalancheTraining: string | null;
  maxElevation: string | null;
  fitness: string | null;
  emailStatus: EmailStatus;
}

export interface SkillAssessmentDetail extends SkillAssessmentListItem {
  skills: { label: string; checked: boolean }[];
  notes: string | null;
  origin: Origin;
}

export interface WaiverListItem {
  id: string;
  createdAt: string;
  signedAt: string;
  signedOn: string;
  participantName: string;
  documentVersion: string;
  /**
   * A boolean, and only ever a boolean. The notes themselves are encrypted at
   * rest and readable only through the audited operator CLI; this portal has
   * no way to decrypt them and is not meant to acquire one.
   */
  medicalPresent: boolean;
  retentionUntil: string;
  erasedAt: string | null;
  emailStatus: EmailStatus;
}

export interface WaiverDetail extends WaiverListItem {
  dateOfBirth: string | null;
  emergencyContact: { name: string; phone: string };
  acknowledgements: { text: string; accepted: boolean }[];
  signatureTyped: string;
  recordHash: string;
  pdfSha256: string;
  erasureRequestedAt: string | null;
  origin: Origin;
}

export interface AuditListItem {
  id: string;
  at: string;
  tableName: string;
  recordId: string;
  action: string;
  actor: string;
  reason: string | null;
}

export interface Stats {
  counts: Record<"registrations" | "feedback" | "skillAssessments" | "waivers", number>;
  lastSevenDays: Record<"registrations" | "feedback" | "skillAssessments" | "waivers", number>;
  attention: {
    pendingTestimonials: number;
    waiversWithMedicalNotes: number;
    waiversPastRetention: number;
  };
  recent: {
    type: "registration" | "feedback" | "skillAssessment" | "waiver";
    id: string;
    at: string;
    name: string | null;
  }[];
}

/* ----------------------------------------------------------- actions ---- */

export function fetchStats(signal?: AbortSignal): Promise<Stats> {
  return adminGet<Stats>("/stats", {}, signal);
}

export function setTestimonialPublished(
  id: string,
  published: boolean,
): Promise<{ id: string; published: boolean; changed: boolean }> {
  return adminPatch(`/feedback/${id}/published`, { published });
}

/**
 * A plain URL rather than a fetch: the browser's own download handling is
 * better than anything rebuilt here, and the read endpoints take no
 * X-Admin-Request header, so an ordinary link works. SameSite=Strict still
 * sends the cookie, because the click starts on this same site.
 */
export function waiverPdfUrl(id: string): string {
  return `${ADMIN_API}/waivers/${id}/pdf`;
}
