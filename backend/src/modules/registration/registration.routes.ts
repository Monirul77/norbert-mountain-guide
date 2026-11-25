/*
 * POST /api/v1/registrations
 *
 * Sequence: validate the wire body -> check the honeypot/timing signals ->
 * persist -> send the guide notification and the submitter's confirmation ->
 * respond. A spam hit after validation returns the same success envelope a
 * real submission gets, but is never persisted and never emailed — see
 * src/lib/honeypot.ts for why that has to happen outside Zod validation.
 */
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import type { FastifyInstance } from "fastify";

import { insertedRow } from "../../db/client.js";
import { registrations } from "../../db/schema.js";
import { buildRegistrationEmails } from "../../lib/email/templates/registration.js";
import { sendTransactionalEmails } from "../../lib/email/index.js";
import { validationErrorFromZod } from "../../lib/errors.js";
import { checkForSpam } from "../../lib/honeypot.js";
import { FORM_RATE_LIMIT } from "../../lib/rateLimits.js";
import { getUserAgent, successEnvelope, summarizeEmailFailures } from "../../lib/submissionHelpers.js";
import { registrationWireSchema, toRegistrationDomain } from "./registration.schema.js";

const SUCCESS_MESSAGE =
  "Thank you — your registration has been received. Norbert reads every enquiry personally and usually replies within 48 hours.";

export function registerRegistrationRoutes(app: FastifyInstance): void {
  app.post(
    "/api/v1/registrations",
    { config: { rateLimit: FORM_RATE_LIMIT } },
    async (request, reply) => {
      const parsed = registrationWireSchema.safeParse(request.body);
      if (!parsed.success) throw validationErrorFromZod(parsed.error);
      const wire = parsed.data;

      const id = randomUUID();
      const submittedAt = new Date().toISOString();

      if (checkForSpam(wire).isSpam) {
        request.log.warn(
          { event: "submission.spam_discarded", form: "registration" },
          "spam submission discarded",
        );
        return reply.status(201).send(successEnvelope(id, submittedAt, SUCCESS_MESSAGE));
      }

      const domain = toRegistrationDomain(wire);

      const row = insertedRow(
        await app.db
          .insert(registrations)
          .values({
            id,
            createdAt: submittedAt,
            submissionIp: request.ip,
            userAgent: getUserAgent(request),
            name: domain.name,
            email: domain.email,
            phone: domain.phone,
            expedition: domain.expedition,
            preferredDates: domain.preferredDates,
            groupSize: domain.groupSize,
            experienceLevel: domain.experienceLevel,
            message: domain.message,
            contactConsent: domain.contactConsent,
          })
          .returning(),
      );

      const { guide, user } = buildRegistrationEmails(domain, { submittedAt: row.createdAt }, app.env);
      const outcomes = await sendTransactionalEmails(app.email, request.log, [guide, user]);
      const [guideOutcome, userOutcome] = outcomes;

      await app.db
        .update(registrations)
        .set({
          notificationSentAt: guideOutcome?.ok ? new Date().toISOString() : null,
          autoresponseSentAt: userOutcome?.ok ? new Date().toISOString() : null,
          emailError: summarizeEmailFailures(outcomes),
        })
        .where(eq(registrations.id, row.id));

      return reply.status(201).send(successEnvelope(row.id, row.createdAt, SUCCESS_MESSAGE));
    },
  );
}
