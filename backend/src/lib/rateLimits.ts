/*
 * Per-route rate-limit configurations for the form endpoints.
 *
 * `src/app.ts` registers `@fastify/rate-limit` globally (100 requests / 15
 * minutes per IP) as a blanket backstop. These tighter, form-specific limits
 * are meant to be applied per-route via Fastify's `config.rateLimit` route
 * option, e.g.:
 *
 *   app.post("/api/v1/registrations", { config: { rateLimit: FORM_RATE_LIMIT } }, handler)
 *
 * They are defined here, ahead of the routes themselves (added in Phase 4–5),
 * so the limits are a single reviewable constant rather than a number typed
 * out at each call site.
 */
import type { RateLimitOptions } from "@fastify/rate-limit";

/** Registration, feedback and skill-assessment submissions. */
export const FORM_RATE_LIMIT: RateLimitOptions = {
  max: 5,
  timeWindow: "10 minutes",
};

/**
 * Waivers are tighter: a legitimate signer submits once. Repeated attempts in
 * a short window are far more likely to be a retry storm or abuse than a
 * second genuine signature.
 */
export const WAIVER_RATE_LIMIT: RateLimitOptions = {
  max: 3,
  timeWindow: "1 hour",
};

/**
 * Chat messages. Looser than a form — a real conversation is several turns —
 * but every request costs money upstream, so this is the cap that bounds what
 * a single visitor (or a script pretending to be one) can spend.
 */
export const CHAT_RATE_LIMIT: RateLimitOptions = {
  max: 15,
  timeWindow: "10 minutes",
};
