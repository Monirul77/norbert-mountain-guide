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

type ArticleSection = { heading?: string; paragraphs: string[] };
type JourneyFact = { label: string; value: string };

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

/**
 * Logged-in admin sessions.
 *
 * Unlike `waivers` and `audit_log` this is ordinary mutable state, not a
 * record: rows are updated (`lastSeenAt`), revoked and pruned. The append-only
 * triggers in migration 0001 are per-table and do not apply here.
 *
 * The cookie carries a random token; only its SHA-256 is stored, so a dump of
 * this table yields nothing an attacker can present as a session.
 */
export const adminSessions = sqliteTable(
  "admin_sessions",
  {
    id: text().primaryKey(),
    /** SHA-256 (hex) of the token in the cookie. Never the token itself. */
    tokenSha256: text().notNull().unique(),
    /**
     * Ties the session to the password that created it — see
     * `passwordFingerprint()` in src/lib/adminPassword.ts. Rotating
     * ADMIN_PASSWORD_HASH changes this value and so revokes every existing
     * session at once, with nothing to remember to run.
     */
    passwordFingerprint: text().notNull(),
    createdAt: timestampNow(),
    /** Absolute cap. Never extended — idle refresh only moves `lastSeenAt`. */
    expiresAt: text().notNull(),
    lastSeenAt: timestampNow(),
    revokedAt: text(),
    ip: text(),
    userAgent: text(),
  },
  (t) => [
    index("admin_sessions_token_idx").on(t.tokenSha256),
    index("admin_sessions_expires_idx").on(t.expiresAt),
  ],
);

/**
 * Failed admin logins, kept so the throttle survives a restart — the in-memory
 * rate limiter does not.
 *
 * Deliberately NOT `audit_log`: that table forbids DELETE, so recording one row
 * per failed attempt there would let anyone inflate the database permanently.
 * These rows are prunable, and only a lockout *event* reaches the audit trail.
 */
export const adminLoginAttempts = sqliteTable(
  "admin_login_attempts",
  {
    id: text().primaryKey(),
    at: timestampNow(),
    ip: text().notNull(),
  },
  (t) => [index("admin_login_attempts_ip_at_idx").on(t.ip, t.at)],
);

export type Registration = typeof registrations.$inferSelect;
export type NewRegistration = typeof registrations.$inferInsert;
export type FeedbackSubmission = typeof feedbackSubmissions.$inferSelect;
export type NewFeedbackSubmission = typeof feedbackSubmissions.$inferInsert;
export type SkillAssessment = typeof skillAssessments.$inferSelect;
export type NewSkillAssessment = typeof skillAssessments.$inferInsert;
export type Waiver = typeof waivers.$inferSelect;
export type NewWaiver = typeof waivers.$inferInsert;

export const stories = sqliteTable(
  "stories",
  {
    id: text().primaryKey(),
    status: text().notNull().default("draft"),
    tagEn: text("tag_en"),
    tagDe: text("tag_de"),
    titleEn: text("title_en").notNull(),
    titleDe: text("title_de").notNull(),
    excerptEn: text("excerpt_en"),
    excerptDe: text("excerpt_de"),
    dateEn: text("date_en"),
    dateDe: text("date_de"),
    readTime: integer("read_time"),
    image: text(),
    altEn: text("alt_en"),
    altDe: text("alt_de"),
    gradient: text(),
    leadEn: text("lead_en"),
    leadDe: text("lead_de"),
    sectionsEn: text("sections_en", { mode: "json" }).$type<ArticleSection[] | null>(),
    sectionsDe: text("sections_de", { mode: "json" }).$type<ArticleSection[] | null>(),
    takeawayEn: text("takeaway_en"),
    takeawayDe: text("takeaway_de"),
    author: text(),
    relatedJourneyId: text("related_journey_id"),
    sample: integer({ mode: "boolean" }).notNull().default(false),
    createdAt: timestampNow(),
    updatedAt: timestampNow(),
    deletedAt: text("deleted_at"),
  },
  (t) => [index("stories_status_idx").on(t.status), index("stories_deleted_idx").on(t.deletedAt)],
);

export const expeditions = sqliteTable(
  "expeditions",
  {
    id: text().primaryKey(),
    status: text().notNull().default("draft"),
    region: text().notNull(),
    title: text().notNull(),
    days: integer(),
    difficulty: text(),
    image: text(),
    altEn: text("alt_en"),
    altDe: text("alt_de"),
    gradient: text(),
    datesEn: text("dates_en"),
    datesDe: text("dates_de"),
    eventTitle: text("event_title"),
    theme: text(),
    createdAt: timestampNow(),
    updatedAt: timestampNow(),
    deletedAt: text("deleted_at"),
  },
  (t) => [index("expeditions_status_idx").on(t.status), index("expeditions_region_idx").on(t.region)],
);

export const journeyReports = sqliteTable(
  "journey_reports",
  {
    id: text().primaryKey(),
    status: text().notNull().default("draft"),
    leadEn: text("lead_en"),
    leadDe: text("lead_de"),
    factsEn: text("facts_en", { mode: "json" }).$type<JourneyFact[] | null>(),
    factsDe: text("facts_de", { mode: "json" }).$type<JourneyFact[] | null>(),
    sectionsEn: text("sections_en", { mode: "json" }).$type<ArticleSection[] | null>(),
    sectionsDe: text("sections_de", { mode: "json" }).$type<ArticleSection[] | null>(),
    takeawayEn: text("takeaway_en"),
    takeawayDe: text("takeaway_de"),
    author: text(),
    relatedStoryId: text("related_story_id"),
    sample: integer({ mode: "boolean" }).notNull().default(false),
    createdAt: timestampNow(),
    updatedAt: timestampNow(),
    deletedAt: text("deleted_at"),
  },
  (t) => [index("journey_reports_status_idx").on(t.status), index("journey_reports_story_idx").on(t.relatedStoryId)],
);

export type AuditLogEntry = typeof auditLog.$inferSelect;
export type NewAuditLogEntry = typeof auditLog.$inferInsert;
export type AdminSession = typeof adminSessions.$inferSelect;
export type NewAdminSession = typeof adminSessions.$inferInsert;
export type AdminLoginAttempt = typeof adminLoginAttempts.$inferSelect;
export type NewAdminLoginAttempt = typeof adminLoginAttempts.$inferInsert;
export type Story = typeof stories.$inferSelect;
export type NewStory = typeof stories.$inferInsert;
export type ExpeditionRecord = typeof expeditions.$inferSelect;
export type NewExpedition = typeof expeditions.$inferInsert;
export type JourneyReportRecord = typeof journeyReports.$inferSelect;
export type NewJourneyReport = typeof journeyReports.$inferInsert;
