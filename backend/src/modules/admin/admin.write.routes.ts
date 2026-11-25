/*
 * The admin portal's only write endpoint.
 *
 *   PATCH /api/v1/admin/feedback/:id/published   { published: boolean }
 *
 * It fills in `feedback_submissions.published`, a column the schema has
 * carried since the beginning — "set by the guide once a consented
 * testimonial actually goes live" — with nothing that writes it.
 *
 * There is deliberately nothing else here, and in particular no waiver edit
 * or delete. The append-only triggers in migration 0001 would abort both, and
 * an endpoint that exists only to return a database error is worse than no
 * endpoint: it suggests the operation is merely restricted rather than
 * impossible.
 */
import { eq } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { z } from "zod";

import { feedbackSubmissions } from "../../db/schema.js";
import { recordAuditLogEntry } from "../../lib/auditLog.js";
import { AppError } from "../../lib/errors.js";
import { okEnvelope } from "../../lib/submissionHelpers.js";
import { assertAdminCsrf } from "./admin.auth.js";
import {
  ADMIN_ROUTE_OPTIONS,
  adminSessionOf,
  auditReason,
  notFound,
  parseId,
} from "./admin.requests.js";

/**
 * Strict, so a typo like `{ publish: true }` is refused rather than silently
 * read as "set published to its default". The body carries one field and
 * there is no reason to tolerate a second.
 */
const publishedBodySchema = z.strictObject({ published: z.boolean() });

export function registerAdminWriteRoutes(app: FastifyInstance): void {
  app.patch("/feedback/:id/published", ADMIN_ROUTE_OPTIONS, async (request) => {
    // A state-changing request, so it carries the full cross-site check —
    // the Origin comparison against ADMIN_ORIGIN and the X-Admin-Request
    // header. See assertAdminCsrf for why neither is derived from the
    // request itself.
    assertAdminCsrf(request, app.env);

    const id = parseId(request);

    const parsed = publishedBodySchema.safeParse(request.body);
    if (!parsed.success) {
      throw AppError.badRequest('The body must be exactly { "published": true } or false.');
    }
    const { published } = parsed.data;

    const [row] = await app.db
      .select({
        id: feedbackSubmissions.id,
        testimonialConsent: feedbackSubmissions.testimonialConsent,
        published: feedbackSubmissions.published,
      })
      .from(feedbackSubmissions)
      .where(eq(feedbackSubmissions.id, id))
      .limit(1);

    if (!row) throw notFound();

    /*
     * Consent is enforced here, not in the UI, because this is the only place
     * it cannot be skipped. Asymmetric on purpose: publishing without consent
     * is refused, but UNpublishing is always allowed. Requiring consent to
     * unpublish would mean a row that somehow went live without it could
     * never be taken down again, which is precisely backwards.
     */
    if (published && !row.testimonialConsent) {
      throw new AppError(
        422,
        "VALIDATION_ERROR",
        "This feedback was not submitted with permission to publish it as a testimonial.",
      );
    }

    /*
     * A no-op writes nothing, and in particular writes no audit row.
     * `audit_log` forbids DELETE, so a row per redundant request would be a
     * permanent, unprunable growth vector reachable by holding down a toggle.
     */
    if (row.published === published) {
      return okEnvelope({ id: row.id, published: row.published, changed: false });
    }

    await app.db
      .update(feedbackSubmissions)
      .set({ published })
      .where(eq(feedbackSubmissions.id, id));

    await recordAuditLogEntry(app.db, {
      tableName: "feedback_submissions",
      recordId: id,
      action: published ? "publish_testimonial" : "unpublish_testimonial",
      actor: app.env.ADMIN_USERNAME,
      reason: auditReason(adminSessionOf(request).id),
    });

    request.log.info(
      { event: published ? "admin.testimonial_published" : "admin.testimonial_unpublished" },
      "testimonial visibility changed",
    );

    return okEnvelope({ id, published, changed: true });
  });
}
