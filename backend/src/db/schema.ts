/*
 * SQLite schema (Drizzle ORM).
 *
 * SQLite has no uuid, boolean, array, inet or timestamptz types, so a few
 * conventions apply throughout:
 *   - ids are TEXT holding a v4 UUID generated in the application
 *   - timestamps are TEXT holding an ISO-8601 UTC string, so a human reading
 *     the file with the sqlite3 CLI sees something meaningful
 *   - booleans are INTEGER 0/1 via Drizzle's boolean mode
 *   - lists are JSON-encoded TEXT
 *   - IP addresses are TEXT
 *
 * Phase 1 is schema only. Nothing writes to these tables yet.
 */
import { sql } from "drizzle-orm";
import { blob, index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/** ISO-8601 UTC. Defaulted in SQL too, so raw INSERTs behave the same. */
const timestampNow = () =>
  text()
    .notNull()
    .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`)
    .$defaultFn(() => new Date().toISOString());

/**
 * Columns every submission table carries: where it came from and what happened
 * to the two emails it triggers (guide notification + autoresponder).
 * Phase 3 fills the email columns in; Phase 1 only defines them.
 */
const submissionColumns = {
  id: text().primaryKey(),
  createdAt: timestampNow(),
  submissionIp: text(),
  userAgent: text(),
  notificationSentAt: text(),
  autoresponseSentAt: text(),
  emailError: text(),
};

export const registrations = sqliteTable(
  "registrations",
  {
    ...submissionColumns,
    name: text().notNull(),
    email: text().notNull(),
    phone: text(),
    expedition: text(),
    preferredDates: text(),
    groupSize: text(),
    experienceLevel: text(),
    message: text(),
    contactConsent: integer({ mode: "boolean" }).notNull().default(false),
  },
  (t) => [
    index("registrations_created_at_idx").on(t.createdAt),
    index("registrations_email_idx").on(t.email),
  ],
);

export const feedbackSubmissions = sqliteTable(
  "feedback_submissions",
  {
    ...submissionColumns,
    // Both nullable: the feedback form marks neither field as required.
    name: text(),
    email: text(),
    expedition: text(),
    rating: text(),
    positives: text(),
    improvements: text(),
    recommend: text(),
    /** The submitter ticked "you may publish this as a testimonial". */
    testimonialConsent: integer({ mode: "boolean" }).notNull().default(false),
    /** Set by the guide once a consented testimonial actually goes live. */
    published: integer({ mode: "boolean" }).notNull().default(false),
  },
  (t) => [
    index("feedback_created_at_idx").on(t.createdAt),
    index("feedback_pending_testimonial_idx").on(t.testimonialConsent, t.published),
  ],
);

export const skillAssessments = sqliteTable(
  "skill_assessments",
  {
    ...submissionColumns,
    name: text().notNull(),
    email: text().notNull(),
    ability: text(),
    yearsExperience: text(),
    avalancheTraining: text(),
    maxElevation: text(),
    fitness: text(),
    /** Which of the five technical-skill boxes were ticked, in form order. */
    skills: text({ mode: "json" }).$type<boolean[]>().notNull(),
    /**
     * Snapshot of the skill labels as worded at submission time. Without this,
     * editing the frontend's label list would silently change the meaning of
     * every historical record.
     */
    skillsLabels: text({ mode: "json" }).$type<string[]>().notNull(),
    notes: text(),
  },
  (t) => [index("skill_assessments_created_at_idx").on(t.createdAt)],
);

/**
 * Signed liability waivers.
 *
 * This table is legally meaningful, so it is append-only (enforced by triggers
 * in migration 0001) and the medical notes are encrypted at rest. Only the
 * erasure, medical and email-status columns may ever change after insert.
 */
export const waivers = sqliteTable(
  "waivers",
  {
    ...submissionColumns,
    // Overridden: a waiver without a verifiable origin is not worth much.
    submissionIp: text().notNull(),
    userAgent: text().notNull(),

    participantName: text().notNull(),
    dateOfBirth: text(),
    emergencyContactName: text().notNull(),
    emergencyContactPhone: text().notNull(),

    // AES-256-GCM, written in Phase 5. Null when the signer left it blank, or
    // after a GDPR erasure has crypto-shredded it.
    medicalCiphertext: blob({ mode: "buffer" }),
    medicalIv: blob({ mode: "buffer" }),
    medicalTag: blob({ mode: "buffer" }),
    medicalKeyId: text(),
    /** Lets the guide see that medical notes exist without decrypting them. */
    medicalPresent: integer({ mode: "boolean" }).notNull().default(false),

    acknowledgements: text({ mode: "json" }).$type<boolean[]>().notNull(),
    /** The exact wording consented to — the acknowledgement text may change later. */
    acknowledgementTexts: text({ mode: "json" }).$type<string[]>().notNull(),

    signatureTyped: text().notNull(),
    /** The date the signer entered. */
    signedOn: text().notNull(),
    /** Server truth, which is what actually counts in a dispute. */
    signedAt: timestampNow(),

    documentVersion: text().notNull(),
    /** sha256 over the canonical JSON of the legally material fields. */
    recordHash: text().notNull(),
    pdfSha256: text().notNull(),
    pdfBytes: blob({ mode: "buffer" }),

    retentionUntil: text().notNull(),
    erasureRequestedAt: text(),
    erasedAt: text(),
  },
  (t) => [
    index("waivers_signed_at_idx").on(t.signedAt),
    index("waivers_participant_idx").on(t.participantName),
    index("waivers_retention_idx").on(t.retentionUntil),
  ],
);

/**
 * Append-only trail of privileged actions: decrypting a waiver's medical notes
 * and performing an erasure. Written by the operator CLI in Phase 6.
 */
export const auditLog = sqliteTable(
  "audit_log",
  {
    id: text().primaryKey(),
    at: timestampNow(),
    tableName: text().notNull(),
    recordId: text().notNull(),
    action: text().notNull(),
    actor: text().notNull(),
    reason: text(),
  },
  (t) => [index("audit_log_at_idx").on(t.at), index("audit_log_record_idx").on(t.recordId)],
);

export type Registration = typeof registrations.$inferSelect;
export type NewRegistration = typeof registrations.$inferInsert;
export type FeedbackSubmission = typeof feedbackSubmissions.$inferSelect;
export type NewFeedbackSubmission = typeof feedbackSubmissions.$inferInsert;
export type SkillAssessment = typeof skillAssessments.$inferSelect;
export type NewSkillAssessment = typeof skillAssessments.$inferInsert;
export type Waiver = typeof waivers.$inferSelect;
export type NewWaiver = typeof waivers.$inferInsert;
export type AuditLogEntry = typeof auditLog.$inferSelect;
export type NewAuditLogEntry = typeof auditLog.$inferInsert;
