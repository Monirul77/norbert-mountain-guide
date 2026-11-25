/*
 * The admin portal's session cookie, its cross-site checks, and the
 * `requireAdmin` gate.
 *
 * Everything here answers one question: may this request act as the guide?
 * The routes in admin.routes.ts use it, and Phase 3's read endpoints will
 * reuse it unchanged.
 */
import { createHash, timingSafeEqual } from "node:crypto";
import type { CookieSerializeOptions } from "@fastify/cookie";
import type { FastifyReply, FastifyRequest, onRequestAsyncHookHandler } from "fastify";

import type { Env } from "../../config/env.js";
import type { AdminSession } from "../../db/schema.js";
import { passwordFingerprint } from "../../lib/adminPassword.js";
import { findValidSession, touchSession } from "../../lib/adminSession.js";
import { AppError } from "../../lib/errors.js";

/**
 * The cookie's name depends on the environment, and deliberately so.
 *
 * The `__Host-` prefix is a browser-enforced contract: a cookie carrying it
 * is refused unless it is Secure, has Path=/ and has no Domain. That turns
 * three attributes we already set into three the browser will not let anyone
 * quietly drop. It also requires HTTPS, which local development over http is
 * not — hence two names, and tests that know both.
 */
const COOKIE_NAME_SECURE = "__Host-admin_session";
const COOKIE_NAME_PLAIN = "admin_session";

/** Required on every mutating admin request. See `assertAdminCsrf`. */
export const ADMIN_REQUEST_HEADER = "x-admin-request";
const ADMIN_REQUEST_HEADER_VALUE = "1";

/**
 * How stale `last_seen_at` may get before a request bothers to rewrite it.
 *
 * Without this, every admin request is also a database write — for a
 * table-heavy UI, a write per keystroke in a search box. A minute of
 * imprecision on an hour-long idle window costs nothing.
 */
const TOUCH_INTERVAL_MS = 60_000;

export function adminCookieName(env: Pick<Env, "NODE_ENV">): string {
  return env.NODE_ENV === "production" ? COOKIE_NAME_SECURE : COOKIE_NAME_PLAIN;
}

/**
 * `SameSite=Strict` is the primary CSRF defence: the browser withholds this
 * cookie from anything another site initiated, top-level navigation included.
 * `HttpOnly` keeps it out of `document.cookie`, so a script injected onto the
 * admin origin cannot read it back.
 */
export function adminCookieOptions(env: Pick<Env, "NODE_ENV">): CookieSerializeOptions {
  return {
    httpOnly: true,
    sameSite: "strict",
    path: "/",
    secure: env.NODE_ENV === "production",
    // No `domain`: scoping the cookie to this exact host is both what
    // `__Host-` demands and what we want regardless.
  };
}

export function readAdminCookie(request: FastifyRequest): string | undefined {
  const value = request.cookies[adminCookieName(request.server.env)];
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

export function setAdminCookie(reply: FastifyReply, token: string, env: Env): void {
  reply.setCookie(adminCookieName(env), token, {
    ...adminCookieOptions(env),
    maxAge: env.ADMIN_SESSION_TTL_MINUTES * 60,
  });
}

export function clearAdminCookie(reply: FastifyReply, env: Env): void {
  reply.clearCookie(adminCookieName(env), adminCookieOptions(env));
}

/** Compares two strings in time independent of where they first differ. */
export function constantTimeEquals(a: string, b: string): boolean {
  // Hashing first makes both operands a fixed 32 bytes, so timingSafeEqual —
  // which throws outright on a length mismatch — cannot leak the length of
  // the configured username either.
  const left = createHash("sha256").update(a, "utf8").digest();
  const right = createHash("sha256").update(b, "utf8").digest();
  return timingSafeEqual(left, right);
}

/**
 * The cross-site check applied to every mutating admin request.
 *
 * Two independent requirements, each of which a cross-origin page fails:
 *
 *   1. `Origin` must equal the configured `ADMIN_ORIGIN`. Deliberately NOT
 *      `request.protocol` + `request.headers.host` — `protocol` depends on
 *      the TRUST_PROXY configuration and `Host` can be attacker-supplied, so
 *      deriving the expected value from the request compares the request
 *      against itself.
 *   2. `X-Admin-Request: 1` must be present. A custom header cannot be sent
 *      cross-origin without a preflight, and the global CORS policy does not
 *      list this header, so that preflight fails and the real request is
 *      never made.
 *
 * Fails closed on a MISSING Origin header, not merely a wrong one. Some
 * same-origin requests omit it, but every admin call comes from the portal's
 * own fetch wrapper, which always sends it — so "absent" here means "not
 * from the portal".
 */
export function assertAdminCsrf(request: FastifyRequest, env: Env): void {
  const header = request.headers[ADMIN_REQUEST_HEADER];
  const origin = request.headers.origin;

  const ok =
    header === ADMIN_REQUEST_HEADER_VALUE &&
    typeof origin === "string" &&
    origin.length > 0 &&
    // Unset ADMIN_ORIGIN is treated as a mismatch rather than as "skip the
    // check". parseEnv refuses to boot with ADMIN_ENABLED and no
    // ADMIN_ORIGIN, so this is a backstop and not the normal path.
    env.ADMIN_ORIGIN !== undefined &&
    origin === env.ADMIN_ORIGIN;

  if (!ok) {
    request.log.warn(
      { event: "admin.csrf_rejected", hasOrigin: typeof origin === "string" },
      "admin request rejected by the cross-site check",
    );
    throw new AppError(403, "FORBIDDEN", "This request did not come from the admin portal.");
  }
}

/** The 401 every unauthenticated admin request gets, worded identically. */
export function unauthorized(): AppError {
  return new AppError(401, "UNAUTHORIZED", "Sign in to continue.");
}

/**
 * Resolves the session for a request, refreshing its idle window.
 *
 * Returns undefined for every failure mode — absent cookie, unknown token,
 * expired, idled out, revoked, or created under a password that has since
 * been rotated — because the caller answers all of them with the same 401.
 */
export async function resolveAdminSession(
  request: FastifyRequest,
  env: Env,
): Promise<AdminSession | undefined> {
  const token = readAdminCookie(request);
  if (!token) return undefined;
  if (!env.ADMIN_PASSWORD_HASH) return undefined;

  const now = new Date();
  const session = await findValidSession(request.server.db, {
    token,
    passwordFingerprint: passwordFingerprint(env.ADMIN_PASSWORD_HASH),
    idleMinutes: env.ADMIN_SESSION_IDLE_MINUTES,
    now,
  });

  if (!session) return undefined;

  if (now.getTime() - new Date(session.lastSeenAt).getTime() >= TOUCH_INTERVAL_MS) {
    await touchSession(request.server.db, session.id, now);
  }

  return session;
}

/**
 * The gate.
 *
 * Registered as an `onRequest` hook on the protected child scope, so every
 * route inside it is covered by construction. There is no path comparison
 * anywhere that a newly added route could fall outside of, and the auth
 * routes are exempt because they live in a sibling scope — not because this
 * function knows anything about them.
 */
export const requireAdmin: onRequestAsyncHookHandler = async function requireAdmin(
  request,
  reply,
) {
  const env = request.server.env;
  const session = await resolveAdminSession(request, env);

  if (!session) {
    // A cookie that no longer resolves is dead weight the browser keeps
    // re-sending; clear it so the UI drops to the login form cleanly.
    if (readAdminCookie(request)) clearAdminCookie(reply, env);
    throw unauthorized();
  }

  request.adminSession = session;
};

declare module "fastify" {
  interface FastifyRequest {
    /** Set by `requireAdmin`; null on every route outside the protected scope. */
    adminSession: AdminSession | null;
  }
}
