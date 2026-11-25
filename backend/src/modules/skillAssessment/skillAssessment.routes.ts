/*
 * POST /api/v1/skill-assessments
 *
 * Same sequence as registration: both `name` and `email` are required on this
 * form, so a user confirmation is always sent.
 */
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import type { FastifyInstance } from "fastify";

import { insertedRow } from "../../db/client.js";
import { skillAssessments } from "../../db/schema.js";
import { buildSkillAssessmentEmails } from "../../lib/email/templates/skillAssessment.js";
import { sendTransactionalEmails } from "../../lib/email/index.js";
import { validationErrorFromZod } from "../../lib/errors.js";
import { checkForSpam } from "../../lib/honeypot.js";
import { FORM_RATE_LIMIT } from "../../lib/rateLimits.js";
import { getUserAgent, successEnvelope, summarizeEmailFailures } from "../../lib/submissionHelpers.js";
import { skillAssessmentWireSchema, toSkillAssessmentDomain } from "./skillAssessment.schema.js";

const SUCCESS_MESSAGE =
  "Thank you — your skill assessment has been received. It helps match you to the right expedition.";

export function registerSkillAssessmentRoutes(app: FastifyInstance): void {
  app.post(
    "/api/v1/skill-assessments",
    { config: { rateLimit: FORM_RATE_LIMIT } },
    async (request, reply) => {
      const parsed = skillAssessmentWireSchema.safeParse(request.body);
      if (!parsed.success) throw validationErrorFromZod(parsed.error);
      const wire = parsed.data;

      const id = randomUUID();
      const submittedAt = new Date().toISOString();

      if (checkForSpam(wire).isSpam) {
        request.log.warn(
          { event: "submission.spam_discarded", form: "skill-assessment" },
          "spam submission discarded",
        );
        return reply.status(201).send(successEnvelope(id, submittedAt, SUCCESS_MESSAGE));
      }

      const domain = toSkillAssessmentDomain(wire);

      const row = insertedRow(
        await app.db
          .insert(skillAssessments)
          .values({
            id,
            createdAt: submittedAt,
            submissionIp: request.ip,
            userAgent: getUserAgent(request),
            name: domain.name,
            email: domain.email,
            ability: domain.ability,
            yearsExperience: domain.yearsExperience,
            avalancheTraining: domain.avalancheTraining,
            maxElevation: domain.maxElevation,
            fitness: domain.fitness,
            skills: domain.skills,
            skillsLabels: domain.skillsLabels,
            notes: domain.notes,
          })
          .returning(),
      );

      const { guide, user } = buildSkillAssessmentEmails(domain, { submittedAt: row.createdAt }, app.env);
      const outcomes = await sendTransactionalEmails(app.email, request.log, [guide, user]);
      const [guideOutcome, userOutcome] = outcomes;

      await app.db
        .update(skillAssessments)
        .set({
          notificationSentAt: guideOutcome?.ok ? new Date().toISOString() : null,
          autoresponseSentAt: userOutcome?.ok ? new Date().toISOString() : null,
          emailError: summarizeEmailFailures(outcomes),
        })
        .where(eq(skillAssessments.id, row.id));

      return reply.status(201).send(successEnvelope(row.id, row.createdAt, SUCCESS_MESSAGE));
    },
  );
}
