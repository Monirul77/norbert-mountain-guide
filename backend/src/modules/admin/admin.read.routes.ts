/*
 * The admin portal's read endpoints.
 *
 * Registered through `adminProtectedRoutes` into the gated child scope in
 * admin.routes.ts, so every route here is behind `requireAdmin` by
 * construction — there is no per-route opt-in to forget.
 *
 * Three rules run through the whole file:
 *
 *   1. COLUMNS ARE PROJECTED, NOT FILTERED. Every query names its columns via
 *      an object from admin.serializers.ts, so the encrypted medical columns
 *      and the in-row PDF blob are never read out of Postgres at all. The
 *      serializers are the second layer, not the only one.
 *   2. SORT IS A MAP LOOKUP. `?sort=` never reaches SQL as text; it selects a
 *      Drizzle column from a per-table allowlist, or is rejected. Everything
 *      else goes through Drizzle's parameterised operators.
 *   3. LISTS WRITE NO AUDIT ROWS. `audit_log` forbids DELETE, so anything
 *      written at browsing rate grows the database permanently. Only the two
 *      genuinely privileged reads — a waiver's detail and its PDF — are
 *      audited, and those are deduplicated per waiver, per session, per day.
 */
import { and, asc, desc, eq, gte, lte, or, sql, type SQL } from "drizzle-orm";
import type { z } from "zod";
import type { AnyPgColumn, PgTable } from "drizzle-orm/pg-core";
import type { FastifyInstance } from "fastify";

import type { Database_ } from "../../db/client.js";
import {
  auditLog,
  feedbackSubmissions,
  registrations,
  skillAssessments,
  waivers,
} from "../../db/schema.js";
import { recordAuditLogEntry, type AuditAction } from "../../lib/auditLog.js";
import { AppError } from "../../lib/errors.js";
import { okEnvelope } from "../../lib/submissionHelpers.js";
import {
  ADMIN_ROUTE_OPTIONS,
  adminSessionOf,
  auditReason,
  notFound,
  parseId,
} from "./admin.requests.js";
import {
  adminListQuerySchema,
  auditListQuerySchema,
  feedbackListQuerySchema,
  registrationListQuerySchema,
  waiverListQuerySchema,
  type AdminListQuery,
} from "./admin.schema.js";
import {
  auditListColumns,
  feedbackDetailColumns,
  feedbackListColumns,
  registrationDetailColumns,
  registrationListColumns,
  skillAssessmentDetailColumns,
  skillAssessmentListColumns,
  toAuditListItem,
  toFeedbackDetail,
  toFeedbackListItem,
  toRegistrationDetail,
  toRegistrationListItem,
  toSkillAssessmentDetail,
  toSkillAssessmentListItem,
  toWaiverDetail,
  toWaiverListItem,
  waiverDetailColumns,
  waiverListColumns,
} from "./admin.serializers.js";

/** How many days "recent" means on the overview. */
const RECENT_WINDOW_DAYS = 7;
/** How many submissions the overview's activity feed carries. */
const RECENT_FEED_SIZE = 10;

type SortAllowlist = Record<string, AnyPgColumn>;

/* ------------------------------------------------------ query helpers --- */

/**
 * Parses a query string against `schema`, turning a failure into a flat 400.
 *
 * Unlike the public forms this names what was wrong: the caller is an
 * authenticated operator, and "pageSize: too big" is help rather than a
 * disclosure. The admin error handler drops `fieldErrors`, so the detail has
 * to live in the message.
 */
function parseQuery<S extends z.ZodType>(schema: S, input: unknown): z.infer<S> {
  const result = schema.safeParse(input);
  if (!result.success) {
    const detail = result.error.issues
      .map((issue) => `${issue.path.join(".") || "query"}: ${issue.message}`)
      .join("; ");
    throw AppError.badRequest(`That query could not be used — ${detail}.`);
  }
  return result.data;
}

/**
 * Resolves `?sort=` and `?dir=` to an ORDER BY clause.
 *
 * `allowed` is a map from the names this endpoint publishes to actual Drizzle
 * columns, so an unknown value is rejected and a known one is never text by
 * the time it reaches SQL.
 */
function orderBy(query: AdminListQuery, allowed: SortAllowlist, fallback: string): SQL {
  const key = query.sort ?? fallback;
  const column = Object.prototype.hasOwnProperty.call(allowed, key) ? allowed[key] : undefined;
  if (!column) {
    throw AppError.badRequest(
      `"${key}" is not a sortable field here — try one of: ${Object.keys(allowed).join(", ")}.`,
    );
  }
  return query.dir === "asc" ? asc(column) : desc(column);
}

/**
 * Restricts a timestamp column to a `from`/`to` day range, inclusive at both
 * ends. The stored values are ISO-8601 text and the bounds are `YYYY-MM-DD`,
 * so the comparison is lexicographic — hence the explicit end-of-day suffix
 * rather than comparing against the bare date, which would exclude the whole
 * of the final day.
 */
function dateRange(column: AnyPgColumn, query: AdminListQuery): SQL[] {
  const clauses: SQL[] = [];
  if (query.from) clauses.push(gte(column, `${query.from}T00:00:00.000Z`));
  if (query.to) clauses.push(lte(column, `${query.to}T23:59:59.999Z`));
  return clauses;
}

/**
 * Case-insensitive "contains" across the columns a table lets you search.
 *
 * `ilike`, not `like`: SQLite's LIKE is case-insensitive for ASCII by
 * default, Postgres's is not. Plain LIKE here would have quietly turned
 * every admin search into a case-sensitive one — the same query, the same
 * index, and fewer results than before.
 *
 * The term is escaped and the comparison carries an explicit ESCAPE clause,
 * so a search for "100%" or "a_b" looks for those characters instead of
 * silently turning into a wildcard. The pattern is still a bound parameter —
 * nothing here is string-built SQL.
 */
function search(query: AdminListQuery, columns: AnyPgColumn[]): SQL | undefined {
  const term = query.q?.trim();
  if (!term) return undefined;

  const pattern = `%${term.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
  // `'\\'` in this template literal is a single backslash in the emitted SQL.
  const clauses = columns.map((column) => sql`${column} ilike ${pattern} escape '\\'`);
  return clauses.length === 1 ? clauses[0] : or(...clauses);
}

/** `?flag=true|false` as a condition, or undefined when the filter is absent. */
function booleanFilter(column: AnyPgColumn, value: "true" | "false" | undefined) {
  if (value === undefined) return undefined;
  return eq(column, value === "true");
}

async function countRows(
  db: Database_,
  table: PgTable,
  where: SQL | undefined,
): Promise<number> {
  // `::int` because Postgres types count(*) as bigint, which node-postgres
  // hands back as a string — without the cast `total` would be text and the
  // page arithmetic in `page()` would concatenate instead of divide.
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(table)
    .where(where);
  return row?.n ?? 0;
}

/** The page envelope every list endpoint returns. */
function page<T>(items: T[], total: number, query: AdminListQuery) {
  return okEnvelope({
    items,
    page: query.page,
    pageSize: query.pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
  });
}

function offset(query: AdminListQuery): number {
  return (query.page - 1) * query.pageSize;
}

/* ------------------------------------------------------------- audit --- */

/**
 * Records a privileged waiver access, at most once per waiver, per session,
 * per day.
 *
 * The deduplication is a SELECT followed by an INSERT rather than an upsert
 * because `audit_log` forbids UPDATE as well as DELETE — reading first is the
 * only option the schema leaves open. Without it, a table the operator
 * re-sorts a few times would write a permanent, unprunable row each time.
 *
 * The session id travels in `reason`, which is what makes the key
 * (waiver, session, day) rather than just (waiver, day): a second sign-in is
 * a genuinely separate access worth recording.
 */
async function auditWaiverAccess(
  db: Database_,
  waiverId: string,
  action: Extract<AuditAction, "view_waiver" | "download_waiver_pdf">,
  actor: string,
  sessionId: string,
): Promise<void> {
  const reason = auditReason(sessionId);
  const day = new Date().toISOString().slice(0, 10);

  const [existing] = await db
    .select({ id: auditLog.id })
    .from(auditLog)
    .where(
      and(
        eq(auditLog.tableName, "waivers"),
        eq(auditLog.recordId, waiverId),
        eq(auditLog.action, action),
        eq(auditLog.reason, reason),
        gte(auditLog.at, `${day}T00:00:00.000Z`),
        lte(auditLog.at, `${day}T23:59:59.999Z`),
      ),
    )
    .limit(1);

  if (existing) return;

  await recordAuditLogEntry(db, {
    tableName: "waivers",
    recordId: waiverId,
    action,
    actor,
    reason,
  });
}

/* ------------------------------------------------------------ routes --- */

const REGISTRATION_SORTS: SortAllowlist = {
  createdAt: registrations.createdAt,
  name: registrations.name,
  email: registrations.email,
  expedition: registrations.expedition,
};

const FEEDBACK_SORTS: SortAllowlist = {
  createdAt: feedbackSubmissions.createdAt,
  name: feedbackSubmissions.name,
  rating: feedbackSubmissions.rating,
  published: feedbackSubmissions.published,
};

const SKILL_ASSESSMENT_SORTS: SortAllowlist = {
  createdAt: skillAssessments.createdAt,
  name: skillAssessments.name,
  ability: skillAssessments.ability,
};

const WAIVER_SORTS: SortAllowlist = {
  signedAt: waivers.signedAt,
  participantName: waivers.participantName,
  retentionUntil: waivers.retentionUntil,
};

const AUDIT_SORTS: SortAllowlist = {
  at: auditLog.at,
  action: auditLog.action,
  tableName: auditLog.tableName,
};

export function registerAdminReadRoutes(app: FastifyInstance): void {
  /* --------------------------------------------------------- overview -- */

  app.get("/stats", ADMIN_ROUTE_OPTIONS, async () => {
    const since = new Date(Date.now() - RECENT_WINDOW_DAYS * 24 * 60 * 60 * 1000).toISOString();

    const [
      totalRegistrations,
      totalFeedback,
      totalSkillAssessments,
      totalWaivers,
      recentRegistrations,
      recentFeedback,
      recentSkillAssessments,
      recentWaivers,
      pendingTestimonials,
      waiversWithMedicalNotes,
      waiversPastRetention,
    ] = await Promise.all([
      countRows(app.db, registrations, undefined),
      countRows(app.db, feedbackSubmissions, undefined),
      countRows(app.db, skillAssessments, undefined),
      countRows(app.db, waivers, undefined),
      countRows(app.db, registrations, gte(registrations.createdAt, since)),
      countRows(app.db, feedbackSubmissions, gte(feedbackSubmissions.createdAt, since)),
      countRows(app.db, skillAssessments, gte(skillAssessments.createdAt, since)),
      countRows(app.db, waivers, gte(waivers.signedAt, since)),
      // The queue this portal exists to clear: consented and not yet live.
      countRows(
        app.db,
        feedbackSubmissions,
        and(
          eq(feedbackSubmissions.testimonialConsent, true),
          eq(feedbackSubmissions.published, false),
        ),
      ),
      countRows(app.db, waivers, eq(waivers.medicalPresent, true)),
      countRows(
        app.db,
        waivers,
        and(lte(waivers.retentionUntil, new Date().toISOString().slice(0, 10)), eq(waivers.medicalPresent, true)),
      ),
    ]);

    const counts = {
      registrations: totalRegistrations,
      feedback: totalFeedback,
      skillAssessments: totalSkillAssessments,
      waivers: totalWaivers,
    };

    const lastSevenDays = {
      registrations: recentRegistrations,
      feedback: recentFeedback,
      skillAssessments: recentSkillAssessments,
      waivers: recentWaivers,
    };

    const attention = {
      pendingTestimonials,
      waiversWithMedicalNotes,
      waiversPastRetention,
    };

    /*
     * A merged feed. Each table contributes at most RECENT_FEED_SIZE rows, so
     * the work is bounded however large the tables get, and the merge happens
     * here rather than as a UNION — four tiny indexed queries read better
     * than one query that has to agree on a column list.
     */
    const [recentRegistrationRows, recentFeedbackRows, recentSkillRows, recentWaiverRows] =
      await Promise.all([
        app.db
          .select({ id: registrations.id, at: registrations.createdAt, name: registrations.name })
          .from(registrations)
          .orderBy(desc(registrations.createdAt))
          .limit(RECENT_FEED_SIZE),
        app.db
          .select({
            id: feedbackSubmissions.id,
            at: feedbackSubmissions.createdAt,
            name: feedbackSubmissions.name,
          })
          .from(feedbackSubmissions)
          .orderBy(desc(feedbackSubmissions.createdAt))
          .limit(RECENT_FEED_SIZE),
        app.db
          .select({
            id: skillAssessments.id,
            at: skillAssessments.createdAt,
            name: skillAssessments.name,
          })
          .from(skillAssessments)
          .orderBy(desc(skillAssessments.createdAt))
          .limit(RECENT_FEED_SIZE),
        app.db
          .select({ id: waivers.id, at: waivers.signedAt, name: waivers.participantName })
          .from(waivers)
          .orderBy(desc(waivers.signedAt))
          .limit(RECENT_FEED_SIZE),
      ]);

    const recent = [
      ...recentRegistrationRows.map((row) => ({ type: "registration" as const, ...row })),
      ...recentFeedbackRows.map((row) => ({ type: "feedback" as const, ...row })),
      ...recentSkillRows.map((row) => ({ type: "skillAssessment" as const, ...row })),
      ...recentWaiverRows.map((row) => ({ type: "waiver" as const, ...row })),
    ]
      .sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0))
      .slice(0, RECENT_FEED_SIZE);

    return okEnvelope({ counts, lastSevenDays, attention, recent });
  });

  /* ---------------------------------------------------- registrations -- */

  app.get("/registrations", ADMIN_ROUTE_OPTIONS, async (request) => {
    const query = parseQuery(registrationListQuerySchema, request.query);
    const where = and(
      ...dateRange(registrations.createdAt, query),
      ...[search(query, [registrations.name, registrations.email, registrations.expedition])].filter(
        (clause): clause is SQL => clause !== undefined,
      ),
      ...[booleanFilter(registrations.contactConsent, query.consent)].filter(
        (clause): clause is SQL => clause !== undefined,
      ),
    );

    const [rows, total] = await Promise.all([
      app.db
        .select(registrationListColumns)
        .from(registrations)
        .where(where)
        .orderBy(orderBy(query, REGISTRATION_SORTS, "createdAt"))
        .limit(query.pageSize)
        .offset(offset(query)),
      countRows(app.db, registrations, where),
    ]);

    return page(rows.map(toRegistrationListItem), total, query);
  });

  app.get("/registrations/:id", ADMIN_ROUTE_OPTIONS, async (request) => {
    const [row] = await app.db
      .select(registrationDetailColumns)
      .from(registrations)
      .where(eq(registrations.id, parseId(request)))
      .limit(1);
    if (!row) throw notFound();
    return okEnvelope(toRegistrationDetail(row));
  });

  /* --------------------------------------------------------- feedback -- */

  app.get("/feedback", ADMIN_ROUTE_OPTIONS, async (request) => {
    const query = parseQuery(feedbackListQuerySchema, request.query);
    const optional = [
      search(query, [
        feedbackSubmissions.name,
        feedbackSubmissions.email,
        feedbackSubmissions.expedition,
      ]),
      query.rating ? eq(feedbackSubmissions.rating, query.rating) : undefined,
      booleanFilter(feedbackSubmissions.testimonialConsent, query.testimonialConsent),
      booleanFilter(feedbackSubmissions.published, query.published),
    ].filter((clause): clause is SQL => clause !== undefined);

    const where = and(...dateRange(feedbackSubmissions.createdAt, query), ...optional);

    const [rows, total] = await Promise.all([
      app.db
        .select(feedbackListColumns)
        .from(feedbackSubmissions)
        .where(where)
        .orderBy(orderBy(query, FEEDBACK_SORTS, "createdAt"))
        .limit(query.pageSize)
        .offset(offset(query)),
      countRows(app.db, feedbackSubmissions, where),
    ]);

    return page(rows.map(toFeedbackListItem), total, query);
  });

  app.get("/feedback/:id", ADMIN_ROUTE_OPTIONS, async (request) => {
    const [row] = await app.db
      .select(feedbackDetailColumns)
      .from(feedbackSubmissions)
      .where(eq(feedbackSubmissions.id, parseId(request)))
      .limit(1);
    if (!row) throw notFound();
    return okEnvelope(toFeedbackDetail(row));
  });

  /* ------------------------------------------------ skill assessments -- */

  app.get("/skill-assessments", ADMIN_ROUTE_OPTIONS, async (request) => {
    const query = parseQuery(adminListQuerySchema, request.query);
    const optional = [search(query, [skillAssessments.name, skillAssessments.email])].filter(
      (clause): clause is SQL => clause !== undefined,
    );
    const where = and(...dateRange(skillAssessments.createdAt, query), ...optional);

    const [rows, total] = await Promise.all([
      app.db
        .select(skillAssessmentListColumns)
        .from(skillAssessments)
        .where(where)
        .orderBy(orderBy(query, SKILL_ASSESSMENT_SORTS, "createdAt"))
        .limit(query.pageSize)
        .offset(offset(query)),
      countRows(app.db, skillAssessments, where),
    ]);

    return page(rows.map(toSkillAssessmentListItem), total, query);
  });

  app.get("/skill-assessments/:id", ADMIN_ROUTE_OPTIONS, async (request) => {
    const [row] = await app.db
      .select(skillAssessmentDetailColumns)
      .from(skillAssessments)
      .where(eq(skillAssessments.id, parseId(request)))
      .limit(1);
    if (!row) throw notFound();
    return okEnvelope(toSkillAssessmentDetail(row));
  });

  /* ---------------------------------------------------------- waivers -- */

  // Metadata only, and no audit row: browsing the index of a filing cabinet
  // is not the same act as opening a file.
  app.get("/waivers", ADMIN_ROUTE_OPTIONS, async (request) => {
    const query = parseQuery(waiverListQuerySchema, request.query);
    const optional = [
      search(query, [waivers.participantName]),
      booleanFilter(waivers.medicalPresent, query.medicalPresent),
    ].filter((clause): clause is SQL => clause !== undefined);

    const where = and(...dateRange(waivers.signedAt, query), ...optional);

    const [rows, total] = await Promise.all([
      app.db
        .select(waiverListColumns)
        .from(waivers)
        .where(where)
        .orderBy(orderBy(query, WAIVER_SORTS, "signedAt"))
        .limit(query.pageSize)
        .offset(offset(query)),
      countRows(app.db, waivers, where),
    ]);

    return page(rows.map(toWaiverListItem), total, query);
  });

  /*
   * A SIDE-EFFECTING GET. It writes an audit row, which `audit_log` makes
   * permanent and unamendable. That is only safe because `SameSite=Strict`
   * withholds the session cookie from anything another site initiated — a
   * relaxed cookie attribute would turn an <img> tag into a way to write
   * undeletable rows into this database. The UI must not prefetch this on
   * hover for the same reason.
   */
  app.get("/waivers/:id", ADMIN_ROUTE_OPTIONS, async (request) => {
    const id = parseId(request);
    const [row] = await app.db
      .select(waiverDetailColumns)
      .from(waivers)
      .where(eq(waivers.id, id))
      .limit(1);
    if (!row) throw notFound();

    await auditWaiverAccess(
      app.db,
      id,
      "view_waiver",
      app.env.ADMIN_USERNAME,
      adminSessionOf(request).id,
    );

    return okEnvelope(toWaiverDetail(row));
  });

  /*
   * Also a side-effecting GET — see the note above, which applies in full.
   *
   * The PDF is the one place a whole blob column is read, and it is read for
   * exactly one row.
   */
  app.get("/waivers/:id/pdf", ADMIN_ROUTE_OPTIONS, async (request, reply) => {
    const id = parseId(request);
    const [row] = await app.db
      .select({ pdfBytes: waivers.pdfBytes, pdfSha256: waivers.pdfSha256 })
      .from(waivers)
      .where(eq(waivers.id, id))
      .limit(1);

    if (!row) throw notFound();
    if (!row.pdfBytes) {
      throw new AppError(404, "NOT_FOUND", "This waiver has no stored PDF.");
    }

    await auditWaiverAccess(
      app.db,
      id,
      "download_waiver_pdf",
      app.env.ADMIN_USERNAME,
      adminSessionOf(request).id,
    );

    return reply
      .header("content-type", "application/pdf")
      .header("content-length", row.pdfBytes.length)
      /*
       * The UUID, never the participant's name. A name in a header is a
       * header-injection vector and a privacy leak into whatever the browser
       * writes the download into; the id is already validated as a UUID by
       * parseId, so it cannot carry a quote or a newline.
       */
      .header("content-disposition", `attachment; filename="waiver-${id}.pdf"`)
      // Also set by the admin scope's onSend hook; stated here because an
      // intermediary caching a signed waiver is the worst outcome this
      // endpoint has.
      .header("cache-control", "no-store")
      .header("x-content-sha256", row.pdfSha256)
      .send(row.pdfBytes);
  });

  /* -------------------------------------------------------- audit log -- */

  app.get("/audit", ADMIN_ROUTE_OPTIONS, async (request) => {
    const query = parseQuery(auditListQuerySchema, request.query);
    const optional = [
      search(query, [auditLog.recordId, auditLog.actor, auditLog.reason]),
      query.action ? eq(auditLog.action, query.action) : undefined,
    ].filter((clause): clause is SQL => clause !== undefined);

    const where = and(...dateRange(auditLog.at, query), ...optional);

    const [rows, total] = await Promise.all([
      app.db
        .select(auditListColumns)
        .from(auditLog)
        .where(where)
        .orderBy(orderBy(query, AUDIT_SORTS, "at"))
        .limit(query.pageSize)
        .offset(offset(query)),
      countRows(app.db, auditLog, where),
    ]);

    return page(rows.map(toAuditListItem), total, query);
  });
}
