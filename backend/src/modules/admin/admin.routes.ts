/*
 * The admin portal's auth routes, and the scope structure that protects
 * everything else.
 *
 *   /api/v1/admin                       adminRoot — cookies, error handler, no CORS
 *     +-- auth/login, auth/logout, auth/session       no gate, by construction
 *     +-- (everything else)                           requireAdmin, by construction
 *
 * The two children are siblings. Authorization is therefore structural: the
 * `requireAdmin` hook lives inside the protected scope, so a route added
 * there is gated whether or not anyone remembers to gate it, and the auth
 * routes are exempt because of where they sit rather than because a path
 * string was compared somewhere.
 *
 * `registerAdminRoutes` is NOT wrapped in `fastify-plugin`. Wrapping it would
 * flatten the encapsulation these guarantees rest on, and would push
 * `requireAdmin` out onto the whole application — 401-ing the public forms.
 */
import cookie from "@fastify/cookie";
import type { FastifyError, FastifyInstance } from "fastify";

import {
  createDecoyHash,
  passwordFingerprint,
  verifyAdminPassword,
} from "../../lib/adminPassword.js";
import {
  clearLoginAttempts,
  countRecentLoginAttempts,
  LOGIN_ATTEMPT_LIMIT,
  LOGIN_ATTEMPT_WINDOW_MINUTES,
  pruneLoginAttempts,
  recordLoginAttempt,
} from "../../lib/adminLoginAttempts.js";
import {
  createSession,
  pruneExpiredSessions,
  revokeAllSessions,
  revokeSessionByToken,
} from "../../lib/adminSession.js";
import { recordAuditLogEntry } from "../../lib/auditLog.js";
import { AppError, buildErrorEnvelope, type ErrorCode } from "../../lib/errors.js";
import { ADMIN_LOGIN_RATE_LIMIT } from "../../lib/rateLimits.js";
import { getUserAgent } from "../../lib/submissionHelpers.js";
import {
  assertAdminCsrf,
  clearAdminCookie,
  constantTimeEquals,
  readAdminCookie,
  requireAdmin,
  resolveAdminSession,
  setAdminCookie,
  unauthorized,
} from "./admin.auth.js";
import { adminLoginSchema } from "./admin.schema.js";

export const ADMIN_PREFIX = "/api/v1/admin";

export interface AdminRoutesOptions {
  /**
   * Where the gated endpoints are registered. Phase 3's read endpoints pass
   * their registrar here; tests pass a probe route to prove the gate holds.
   * Everything registered through this callback is behind `requireAdmin`
   * with no further opt-in.
   */
  protectedRoutes?: (scope: FastifyInstance) => void;
}

/** The one message every failed sign-in returns, whatever actually went wrong. */
const INVALID_CREDENTIALS = "Invalid credentials.";

export async function registerAdminRoutes(
  app: FastifyInstance,
  options: AdminRoutesOptions = {},
): Promise<void> {
  // Built once at boot, not per request: a decoy generated per attempt would
  // add its own cost to exactly the branch whose cost must stay constant.
  const decoyHash = createDecoyHash(app.env.ADMIN_PASSWORD_HASH);

  await app.register(
    async (adminRoot) => {
      // @fastify/cookie is fastify-plugin-wrapped, so it attaches to THIS
      // scope rather than creating a child of it — cookie parsing covers the
      // admin tree and nothing else. The public API stays cookie-free.
      await adminRoot.register(cookie);

      adminRoot.decorateRequest("adminSession", null);

      /*
       * Encapsulated error handler. The root handler at src/app.ts echoes
       * `error.message` for any 4xx, which is right for form validation and
       * wrong here: a non-AppError 4xx under this prefix comes from routing
       * or (in Phase 5) static file handling, and its message can describe
       * internal paths. Only AppError messages — ones this module wrote
       * deliberately — are passed through.
       */
      adminRoot.setErrorHandler((error: FastifyError | AppError, request, reply) => {
        if (error instanceof AppError) {
          if (error.statusCode >= 500) {
            request.log.error({ err: error }, "admin request failed");
          } else {
            request.log.warn(
              { code: error.code, statusCode: error.statusCode, reason: error.message },
              "admin request rejected",
            );
          }
          // fieldErrors are deliberately dropped: no admin response names a
          // field, so a validation failure cannot become a credential oracle.
          reply
            .status(error.statusCode)
            .send(buildErrorEnvelope(request.id, error.code, error.message));
          return;
        }

        const statusCode = error.statusCode ?? 500;
        if (statusCode >= 500) {
          request.log.error({ err: error }, "admin request failed");
        } else {
          request.log.warn(
            { statusCode, reason: error.message },
            "admin request rejected",
          );
        }
        const { code, message } = genericAdminError(statusCode);
        reply.status(statusCode).send(buildErrorEnvelope(request.id, code, message));
      });

      /*
       * The portal's own 404, so that an unrecognised path under this prefix
       * is still answered *inside* this scope.
       *
       * Without it the root handler in src/app.ts answers, and because that
       * reply is produced in the root context the `onSend` hook below never
       * runs — so `/api/v1/admin/<typo>` came back carrying the public
       * site's `access-control-allow-origin`, the one header this scope
       * exists to remove. Nothing in that envelope is sensitive, but an
       * isolation rule with an exception in it is not an isolation rule.
       *
       * Setting one here is safe where a second call in src/app.ts's own
       * context would throw FST_ERR_NOT_FOUND_HANDLER_ALREADY_SET: this is an
       * encapsulated child context with its own prefix.
       */
      adminRoot.setNotFoundHandler((request, reply) => {
        // No URL echo at all, unlike the root handler. A path under this
        // prefix is worth nothing to reflect and the scope's error envelopes
        // are deliberately uninformative.
        reply.status(404).send(buildErrorEnvelope(request.id, "NOT_FOUND", "Not found."));
      });

      adminRoot.addHook("onSend", async (_request, reply) => {
        /*
         * Strip the CORS headers the global policy added.
         *
         * The public site's origin is in CORS_ALLOWED_ORIGINS, so without
         * this its JavaScript could read admin responses if it ever managed
         * to get the cookie sent. SameSite=Strict and `credentials: false`
         * already prevent that twice over; removing the header makes the
         * isolation structural rather than resting on one cookie attribute.
         *
         * Done here rather than by re-registering @fastify/cors with
         * `origin: false`, which would not remove a header the parent scope
         * has already set.
         */
        reply.removeHeader("access-control-allow-origin");
        reply.removeHeader("access-control-allow-credentials");
        // Nothing under this prefix is ever cacheable; some of it (Phase 3)
        // is a signed legal document.
        reply.header("cache-control", "no-store");
      });

      // ---- Auth routes: reachable without a session, by construction ----
      await adminRoot.register(async (authScope) => {
        authScope.post(
          "/auth/login",
          { config: { rateLimit: ADMIN_LOGIN_RATE_LIMIT } },
          async (request, reply) => {
            const env = authScope.env;
            assertAdminCsrf(request, env);

            const now = new Date();
            const ip = request.ip;

            /*
             * The restart-proof half of the throttle. @fastify/rate-limit
             * counts in memory and forgets everything when the process
             * restarts — which, on an instance that spins down when idle,
             * anyone can arrange by waiting.
             */
            if ((await countRecentLoginAttempts(authScope.db, ip, now)) >= LOGIN_ATTEMPT_LIMIT) {
              throw new AppError(
                429,
                "RATE_LIMITED",
                "Too many sign-in attempts. Try again later.",
              );
            }

            const parsed = adminLoginSchema.safeParse(request.body);
            if (!parsed.success) {
              // No fieldErrors, and the same wording as a wrong password:
              // the shape of the body is not worth telling anyone about.
              throw new AppError(400, "BAD_REQUEST", INVALID_CREDENTIALS);
            }

            const { username, password } = parsed.data;
            const usernameMatches = constantTimeEquals(username, env.ADMIN_USERNAME);

            /*
             * The decoy runs whenever the username is wrong, so a probe
             * cannot tell a valid username from an invalid one by timing the
             * response. It carries the real hash's cost parameters, so the
             * two branches cost the same work rather than merely both
             * running scrypt.
             */
            const against =
              usernameMatches && env.ADMIN_PASSWORD_HASH ? env.ADMIN_PASSWORD_HASH : decoyHash;
            const passwordMatches = await verifyAdminPassword(password, against);

            if (!usernameMatches || !passwordMatches) {
              await registerFailedAttempt(authScope, ip, now);
              request.log.warn({ event: "admin.login_failed" }, "admin sign-in rejected");
              throw new AppError(401, "UNAUTHORIZED", INVALID_CREDENTIALS);
            }

            // Bounded housekeeping, on the one event that grows both tables.
            await pruneExpiredSessions(authScope.db, now);
            await pruneLoginAttempts(authScope.db, now);
            // One account, one active session: an unnoticed stolen cookie
            // dies the next time the real operator signs in.
            await revokeAllSessions(authScope.db, now);

            const session = await createSession(authScope.db, {
              passwordFingerprint: passwordFingerprint(env.ADMIN_PASSWORD_HASH as string),
              ttlMinutes: env.ADMIN_SESSION_TTL_MINUTES,
              ip,
              userAgent: getUserAgent(request) ?? null,
              now,
            });

            await clearLoginAttempts(authScope.db, ip);

            await recordAuditLogEntry(authScope.db, {
              tableName: "admin_sessions",
              recordId: session.id,
              action: "admin_login",
              actor: env.ADMIN_USERNAME,
            });

            setAdminCookie(reply, session.token, env);
            request.log.info({ event: "admin.login" }, "admin signed in");
            return reply.status(204).send();
          },
        );

        /*
         * POST, never GET: a GET logout can be triggered by any <img> tag, and
         * is also the kind of link a browser or prefetcher follows on its own.
         *
         * Deliberately NOT behind `requireAdmin`. An already-expired session
         * must still clear its cookie, or the browser keeps re-sending a dead
         * one and the portal looks stuck.
         */
        authScope.post("/auth/logout", async (request, reply) => {
          const env = authScope.env;
          assertAdminCsrf(request, env);

          const token = readAdminCookie(request);
          if (token) {
            const sessionId = await revokeSessionByToken(authScope.db, token);
            if (sessionId) {
              await recordAuditLogEntry(authScope.db, {
                tableName: "admin_sessions",
                recordId: sessionId,
                action: "admin_logout",
                actor: env.ADMIN_USERNAME,
              });
            }
          }

          clearAdminCookie(reply, env);
          return reply.status(204).send();
        });

        /*
         * What the SPA calls on load to decide between the dashboard and the
         * login form. Safe and side-effect-free apart from the idle refresh,
         * so it needs no CSRF check — SameSite=Strict already withholds the
         * cookie from anything another site initiated.
         */
        authScope.get("/auth/session", async (request, reply) => {
          const env = authScope.env;
          const session = await resolveAdminSession(request, env);

          if (!session) {
            if (readAdminCookie(request)) clearAdminCookie(reply, env);
            throw unauthorized();
          }

          return {
            ok: true as const,
            data: {
              username: env.ADMIN_USERNAME,
              expiresAt: session.expiresAt,
            },
          };
        });
      });

      // ---- Protected routes: gated by construction ----
      await adminRoot.register(async (protectedScope) => {
        protectedScope.addHook("onRequest", requireAdmin);
        options.protectedRoutes?.(protectedScope);
      });
    },
    { prefix: ADMIN_PREFIX },
  );
}

/**
 * Records a failed attempt and, exactly once per lockout, writes the audit
 * row.
 *
 * "Exactly once" is the whole point: `audit_log` forbids DELETE, so a row per
 * attempt would let anyone grow the database permanently from outside. Firing
 * on the attempt that *reaches* the limit gives one durable, tamper-proof
 * record of each lockout and nothing more. The IP is recorded because a
 * lockout without one is evidence of nothing — the same trade-off waiver rows
 * already make with `submission_ip`.
 */
async function registerFailedAttempt(
  app: FastifyInstance,
  ip: string,
  now: Date,
): Promise<void> {
  await recordLoginAttempt(app.db, ip, now);

  if ((await countRecentLoginAttempts(app.db, ip, now)) === LOGIN_ATTEMPT_LIMIT) {
    await recordAuditLogEntry(app.db, {
      tableName: "admin_sessions",
      recordId: ip,
      action: "admin_login_locked_out",
      actor: `ip:${ip}`,
      reason: `${LOGIN_ATTEMPT_LIMIT} failed sign-in attempts within ${LOGIN_ATTEMPT_WINDOW_MINUTES} minutes`,
    });
  }
}

/** Status-derived code and wording for anything that is not an AppError. */
function genericAdminError(statusCode: number): { code: ErrorCode; message: string } {
  if (statusCode === 401) return { code: "UNAUTHORIZED", message: "Sign in to continue." };
  if (statusCode === 403) return { code: "FORBIDDEN", message: "Not allowed." };
  if (statusCode === 404) return { code: "NOT_FOUND", message: "Not found." };
  if (statusCode === 413) {
    return { code: "PAYLOAD_TOO_LARGE", message: "That request was too large." };
  }
  if (statusCode === 429) {
    return { code: "RATE_LIMITED", message: "Too many requests. Try again later." };
  }
  if (statusCode >= 500) {
    return { code: "INTERNAL_ERROR", message: "Something went wrong. Please try again." };
  }
  return { code: "BAD_REQUEST", message: "That request could not be processed." };
}
