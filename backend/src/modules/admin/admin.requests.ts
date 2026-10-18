/*
 * Small pieces every gated admin route needs: the route options, the id
 * parser, the session accessor, and the one 404 they all return.
 *
 * Separate from both route files because the read endpoints and the one write
 * endpoint need the same answers to the same questions, and a second copy of
 * "what does a bad id do" is exactly the kind of thing that drifts.
 */
import type { FastifyRequest } from "fastify";

import type { AdminSession } from "../../db/schema.js";
import { AppError } from "../../lib/errors.js";
import { ADMIN_API_RATE_LIMIT } from "../../lib/rateLimits.js";
import { adminIdParamSchema } from "./admin.schema.js";

/**
 * Applied to every route under the gated scope. Without it the global
 * 100/15min backstop — sized for someone filling in one contact form — would
 * lock the guide out of his own portal a few minutes into using it.
 */
export const ADMIN_ROUTE_OPTIONS = { config: { rateLimit: ADMIN_API_RATE_LIMIT } };

export function notFound(): AppError {
  return new AppError(404, "NOT_FOUND", "No such record.");
}

export function parseId(request: FastifyRequest): string {
  const result = adminIdParamSchema.safeParse(request.params);
  // A malformed id is a request for a record that cannot exist, so it gets
  // the same answer as one that merely does not: no probing for id formats.
  if (!result.success) throw notFound();
  return result.data.id;
}

/** The session `requireAdmin` resolved. Non-null inside the protected scope. */
export function adminSessionOf(request: FastifyRequest): AdminSession {
  const resolved = request.adminSession;
  if (!resolved) {
    // Unreachable through the gated scope; a guard rather than a cast, so a
    // future route registered in the wrong place fails loudly.
    throw new AppError(401, "UNAUTHORIZED", "Sign in to continue.");
  }
  return resolved;
}

/**
 * The `reason` recorded against a privileged action, carrying the session it
 * happened under. Also the deduplication key for the waiver reads — see
 * `auditWaiverAccess` in admin.read.routes.ts.
 */
export function auditReason(sessionId: string): string {
  return `admin portal, session ${sessionId}`;
}
