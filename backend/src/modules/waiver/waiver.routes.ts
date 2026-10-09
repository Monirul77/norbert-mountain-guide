/*
 * POST /api/v1/waivers
 *
 * Sequence: validate shape -> check the honeypot/timing signals -> validate
 * the waiver's own business rules (all acknowledgements ticked, signature
 * matches name) -> encrypt + hash + render PDF + persist as one unit
 * (src/modules/waiver/waiver.service.ts) -> email the guide (no medical
 * content, no PDF attachment — see src/lib/email/templates/waiver.ts) ->
 * respond. Spam is dropped before any of the expensive encryption/PDF work,
 * exactly as cheaply as the other three routes drop it.
 *
 * There is deliberately no `user` email attempt here: the waiver form collects
 * no signer email address (frontend/src/app/waiver/page.tsx), so there is
 * nothing to send a confirmation — or the PDF — to. See buildWaiverEmails.
 */
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import type { FastifyInstance } from "fastify";

import { waivers } from "../../db/schema.js";
import { buildWaiverEmails } from "../../lib/email/templates/waiver.js";
import { sendTransactionalEmails } from "../../lib/email/index.js";
import { validationErrorFromZod, AppError } from "../../lib/errors.js";
import { checkForSpam } from "../../lib/honeypot.js";
import { WAIVER_RATE_LIMIT } from "../../lib/rateLimits.js";
import { getUserAgent, successEnvelope, summarizeEmailFailures } from "../../lib/submissionHelpers.js";
import {
  toWaiverDomain,
  validateWaiverBusinessRules,
  waiverWireSchema,
} from "./waiver.schema.js";
import { createWaiverRecord } from "./waiver.service.js";

const SUCCESS_MESSAGE =
  "Thank you — your signed waiver has been received and recorded.";

export function registerWaiverRoutes(app: FastifyInstance): void {
  app.post(
    "/api/v1/waivers",
    { config: { rateLimit: WAIVER_RATE_LIMIT } },
    async (request, reply) => {
      const parsed = waiverWireSchema.safeParse(request.body);
      if (!parsed.success) throw validationErrorFromZod(parsed.error);
      const wire = parsed.data;

      const id = randomUUID();
      const fallbackSubmittedAt = new Date().toISOString();

      if (checkForSpam(wire).isSpam) {
        request.log.warn(
          { event: "submission.spam_discarded", form: "waiver" },
          "spam submission discarded",
        );
        return reply.status(201).send(successEnvelope(id, fallbackSubmittedAt, SUCCESS_MESSAGE));
      }

      const businessRuleErrors = validateWaiverBusinessRules(wire);
      if (Object.keys(businessRuleErrors).length > 0) {
        throw AppError.validation(businessRuleErrors);
      }

      const domain = toWaiverDomain(wire);

      let record;
      try {
        record = await createWaiverRecord(
          app.db,
          domain,
          { id, submissionIp: request.ip, userAgent: getUserAgent(request) ?? "unknown" },
          app.env,
        );
      } catch (error) {
        // A missing/malformed MEDICAL_ENCRYPTION_KEY is a deployment problem,
        // not something the submitter did wrong — never a 4xx.
        request.log.error({ err: error, event: "waiver.record_creation_failed" }, "failed to create waiver record");
        throw new AppError(500, "INTERNAL_ERROR", "Something went wrong. Please try again.");
      }

      // No `recipientEmail` / `pdf` — see this module's docblock and
      // buildWaiverEmails' own doc comment for why that is deliberate, not
      // an oversight.
      const { guide } = buildWaiverEmails(domain, record.row.signedAt, app.env);
      const outcomes = await sendTransactionalEmails(app.email, request.log, [guide]);

      app.db
        .update(waivers)
        .set({
          notificationSentAt: outcomes[0]?.ok ? new Date().toISOString() : null,
          emailError: summarizeEmailFailures(outcomes),
        })
        .where(eq(waivers.id, record.row.id))
        .run();

      return reply
        .status(201)
        .send(successEnvelope(record.row.id, record.row.signedAt, SUCCESS_MESSAGE));
    },
  );
}
