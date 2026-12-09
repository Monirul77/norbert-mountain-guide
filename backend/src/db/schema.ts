/*
 * PostgreSQL schema (Drizzle ORM).
 *
 * Postgres has native uuid, boolean, jsonb, bytea and timestamptz types, but
 * this schema deliberately keeps the conventions the data was first written
 * with, so a migrated row is byte-for-byte the row it was before:
 *   - ids are TEXT holding a v4 UUID generated in the application
 *   - timestamps are TEXT holding an ISO-8601 UTC string, so every `<`/`>=`
 *     comparison in the codebase stays a correct chronological comparison and
 *     a human reading the table with psql sees something meaningful
 *   - booleans are real BOOLEAN (Postgres has the type; SQLite did not)
 *   - lists are JSONB, which round-trips the same JS values the previous
 *     JSON-encoded TEXT columns did
 *   - binary data is BYTEA (Postgres has the type; SQLite used BLOB)
 *   - IP addresses are TEXT
 */
import { sql } from "drizzle-orm";
import { boolean, customType, index, integer, jsonb, pgTable, text } from "drizzle-orm/pg-core";

type ArticleFigure = {
  src: string;
  alt: string;
  width: number;
  height: number;
  afterParagraph: number;
};
type ArticleSection = {
  heading?: string;
  paragraphs: string[];
  figures?: ArticleFigure[];
};
type JourneyFact = { label: string; value: string };

/**
 * `bytea`, as a Buffer on both sides.
 *
 * drizzle-orm's pg-core ships no bytea builder, and node-postgres already
 * hands back a Buffer for the type and accepts one as a parameter, so both
 * directions are the identity function.
 */
const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType() {
    return "bytea";
  },
});

/**
 * ISO-8601 UTC. Defaulted in SQL too, so raw INSERTs behave the same.
 *
 * `to_char(... 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')` reproduces exactly what
 * SQLite's `strftime('%Y-%m-%dT%H:%M:%fZ', 'now')` produced, and exactly what
 * JavaScript's `Date#toISOString()` produces — millisecond precision, `T`
 * separator, trailing `Z`. Anything coarser would break the lexicographic
 * date-range filters the admin endpoints rely on.
 */
const timestampNow = () =>
  text()
    .notNull()
    .default(sql`(to_char(now() AT TIME ZONE 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'))`)
    .$defaultFn(() => new Date().toISOString());

/**
 * Columns every submission table carries: where it came from and what happened
 * to the two emails it triggers (guide notification + autoresponder).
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

export const registrations = pgTable(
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
    contactConsent: boolean().notNull().default(false),
  },
  (t) => [
    index("registrations_created_at_idx").on(t.createdAt),
    index("registrations_email_idx").on(t.email),
  ],
);

export const feedbackSubmissions = pgTable(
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
    testimonialConsent: boolean().notNull().default(false),
    /** Set by the guide once a consented testimonial actually goes live. */
    published: boolean().notNull().default(false),
  },
  (t) => [
    index("feedback_created_at_idx").on(t.createdAt),
    index("feedback_pending_testimonial_idx").on(t.testimonialConsent, t.published),
  ],
);

export const skillAssessments = pgTable(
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
    skills: jsonb().$type<boolean[]>().notNull(),
    /**
     * Snapshot of the skill labels as worded at submission time. Without this,
     * editing the frontend's label list would silently change the meaning of
     * every historical record.
     */
    skillsLabels: jsonb().$type<string[]>().notNull(),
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
export const waivers = pgTable(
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

    // AES-256-GCM. Null when the signer left it blank, or after a GDPR
    // erasure has crypto-shredded it.
    medicalCiphertext: bytea(),
    medicalIv: bytea(),
    medicalTag: bytea(),
    medicalKeyId: text(),
    /** Lets the guide see that medical notes exist without decrypting them. */
    medicalPresent: boolean().notNull().default(false),

    acknowledgements: jsonb().$type<boolean[]>().notNull(),
    /** The exact wording consented to — the acknowledgement text may change later. */
    acknowledgementTexts: jsonb().$type<string[]>().notNull(),

    signatureTyped: text().notNull(),
    /** The date the signer entered. */
    signedOn: text().notNull(),
    /** Server truth, which is what actually counts in a dispute. */
    signedAt: timestampNow(),

    documentVersion: text().notNull(),
    /** sha256 over the canonical JSON of the legally material fields. */
    recordHash: text().notNull(),
    pdfSha256: text().notNull(),
    pdfBytes: bytea(),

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
 * and performing an erasure. Written by the operator CLI.
 */
export const auditLog = pgTable(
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
export const adminSessions = pgTable(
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
export const adminLoginAttempts = pgTable(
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

export const stories = pgTable(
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
    sectionsEn: jsonb("sections_en").$type<ArticleSection[] | null>(),
    sectionsDe: jsonb("sections_de").$type<ArticleSection[] | null>(),
    takeawayEn: text("takeaway_en"),
    takeawayDe: text("takeaway_de"),
    author: text(),
    relatedJourneyId: text("related_journey_id"),
    sample: boolean().notNull().default(false),
    createdAt: timestampNow(),
    updatedAt: timestampNow(),
    deletedAt: text("deleted_at"),
  },
  (t) => [index("stories_status_idx").on(t.status), index("stories_deleted_idx").on(t.deletedAt)],
);

export const expeditions = pgTable(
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

export const journeyReports = pgTable(
  "journey_reports",
  {
    id: text().primaryKey(),
    status: text().notNull().default("draft"),
    leadEn: text("lead_en"),
    leadDe: text("lead_de"),
    factsEn: jsonb("facts_en").$type<JourneyFact[] | null>(),
    factsDe: jsonb("facts_de").$type<JourneyFact[] | null>(),
    sectionsEn: jsonb("sections_en").$type<ArticleSection[] | null>(),
    sectionsDe: jsonb("sections_de").$type<ArticleSection[] | null>(),
    takeawayEn: text("takeaway_en"),
    takeawayDe: text("takeaway_de"),
    author: text(),
    relatedStoryId: text("related_story_id"),
    sample: boolean().notNull().default(false),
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
