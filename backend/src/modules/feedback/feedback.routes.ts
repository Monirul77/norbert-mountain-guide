/*
 * POST /api/v1/feedback
 *
 * Same sequence as registration, with one difference: neither `name` nor
 * `email` is required on this form, so `buildFeedbackEmails` may return no
 * `user` message at all. When that happens, only the guide is emailed and
 * `autoresponseSentAt` stays null — there was never an address to send a
 * confirmation to, which is not a failure.
 */
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import type { FastifyInstance } from "fastify";

import { insertedRow } from "../../db/client.js";
import { feedbackSubmissions } from "../../db/schema.js";
import { buildFeedbackEmails } from "../../lib/email/templates/feedback.js";
import { sendTransactionalEmails, type EmailMessage } from "../../lib/email/index.js";
import { validationErrorFromZod } from "../../lib/errors.js";
import { checkForSpam } from "../../lib/honeypot.js";
import { FORM_RATE_LIMIT } from "../../lib/rateLimits.js";
import { getUserAgent, successEnvelope, summarizeEmailFailures } from "../../lib/submissionHelpers.js";
import { feedbackWireSchema, toFeedbackDomain } from "./feedback.schema.js";

const SUCCESS_MESSAGE = "Thank you for sharing your feedback.";

export function registerFeedbackRoutes(app: FastifyInstance): void {
  app.post(
    "/api/v1/feedback",
    { config: { rateLimit: FORM_RATE_LIMIT } },
    async (request, reply) => {
      const parsed = feedbackWireSchema.safeParse(request.body);
      if (!parsed.success) throw validationErrorFromZod(parsed.error);
      const wire = parsed.data;

      const id = randomUUID();
      const submittedAt = new Date().toISOString();

      if (checkForSpam(wire).isSpam) {
        request.log.warn(
          { event: "submission.spam_discarded", form: "feedback" },
          "spam submission discarded",
        );
        return reply.status(201).send(successEnvelope(id, submittedAt, SUCCESS_MESSAGE));
      }

      const domain = toFeedbackDomain(wire);

      const row = insertedRow(
        await app.db
          .insert(feedbackSubmissions)
          .values({
            id,
            createdAt: submittedAt,
            submissionIp: request.ip,
            userAgent: getUserAgent(request),
            name: domain.name,
            email: domain.email,
            expedition: domain.expedition,
            rating: domain.rating,
            positives: domain.positives,
            improvements: domain.improvements,
            recommend: domain.recommend,
            testimonialConsent: domain.testimonialConsent,
          })
          .returning(),
      );

      const { guide, user } = buildFeedbackEmails(domain, { submittedAt: row.createdAt }, app.env);
      const messages: EmailMessage[] = user ? [guide, user] : [guide];
      const outcomes = await sendTransactionalEmails(app.email, request.log, messages);
      const [guideOutcome, userOutcome] = outcomes;

      await app.db
        .update(feedbackSubmissions)
        .set({
          notificationSentAt: guideOutcome?.ok ? new Date().toISOString() : null,
          // Stays null — never attempted — when there was no email to send to.
          autoresponseSentAt: user && userOutcome?.ok ? new Date().toISOString() : null,
          emailError: summarizeEmailFailures(outcomes),
        })
        .where(eq(feedbackSubmissions.id, row.id));

      return reply.status(201).send(successEnvelope(row.id, row.createdAt, SUCCESS_MESSAGE));
    },
  );
}
