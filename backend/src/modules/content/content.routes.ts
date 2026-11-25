import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { and, eq, isNull } from "drizzle-orm";
import fastifyStatic from "@fastify/static";
import { fileTypeFromBuffer } from "file-type";
import type { FastifyInstance } from "fastify";
import { z } from "zod";

import { expeditions, journeyReports, stories } from "../../db/schema.js";
import { recordAuditLogEntry } from "../../lib/auditLog.js";
import { AppError, validationErrorFromZod } from "../../lib/errors.js";
import { okEnvelope } from "../../lib/submissionHelpers.js";
import { assertAdminCsrf } from "../admin/admin.auth.js";
import { ADMIN_ROUTE_OPTIONS, adminSessionOf, auditReason, notFound } from "../admin/admin.requests.js";
import { expeditionSchema, journeyReportSchema, storySchema } from "./content.schema.js";
import { toExpeditionPublic, toJourneyReportPublic, toStoryPublic } from "./content.serializers.js";

const statusBodySchema = z.object({ status: z.enum(["draft", "published", "archived"]) });
const contentIdPattern = /^[A-Za-z0-9][A-Za-z0-9_-]{0,119}$/;
export const MAX_CONTENT_IMAGE_BYTES = 8 * 1024 * 1024;
const DEFAULT_UPLOAD_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "../../../data/uploads");
const IMAGE_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
} as const;

function parseContentId(request: { params: unknown }): string {
  const id = (request.params as { id?: unknown }).id;
  if (typeof id !== "string" || !contentIdPattern.test(id)) throw notFound();
  return id;
}

function saveStoryValues(input: z.infer<typeof storySchema>) {
  return {
    status: input.status,
    tagEn: input.tagEn ?? null,
    tagDe: input.tagDe ?? null,
    titleEn: input.titleEn,
    titleDe: input.titleDe,
    excerptEn: input.excerptEn ?? null,
    excerptDe: input.excerptDe ?? null,
    dateEn: input.dateEn ?? null,
    dateDe: input.dateDe ?? null,
    readTime: input.readTime ?? null,
    image: input.image ?? null,
    altEn: input.altEn ?? null,
    altDe: input.altDe ?? null,
    gradient: input.gradient ?? null,
    leadEn: input.leadEn ?? null,
    leadDe: input.leadDe ?? null,
    sectionsEn: input.sectionsEn ?? null,
    sectionsDe: input.sectionsDe ?? null,
    takeawayEn: input.takeawayEn ?? null,
    takeawayDe: input.takeawayDe ?? null,
    author: input.author ?? null,
    relatedJourneyId: input.relatedJourneyId ?? null,
    sample: Boolean(input.sample),
    updatedAt: new Date().toISOString(),
  };
}

function saveExpeditionValues(input: z.infer<typeof expeditionSchema>) {
  return {
    status: input.status,
    region: input.region,
    title: input.title,
    days: input.days ?? null,
    difficulty: input.difficulty ?? null,
    image: input.image ?? null,
    altEn: input.altEn ?? null,
    altDe: input.altDe ?? null,
    gradient: input.gradient ?? null,
    datesEn: input.datesEn ?? null,
    datesDe: input.datesDe ?? null,
    eventTitle: input.eventTitle ?? null,
    theme: input.theme ?? null,
    updatedAt: new Date().toISOString(),
  };
}

function saveJourneyReportValues(input: z.infer<typeof journeyReportSchema>) {
  return {
    status: input.status,
    leadEn: input.leadEn ?? null,
    leadDe: input.leadDe ?? null,
    factsEn: input.factsEn ?? null,
    factsDe: input.factsDe ?? null,
    sectionsEn: input.sectionsEn ?? null,
    sectionsDe: input.sectionsDe ?? null,
    takeawayEn: input.takeawayEn ?? null,
    takeawayDe: input.takeawayDe ?? null,
    author: input.author ?? null,
    relatedStoryId: input.relatedStoryId ?? null,
    sample: Boolean(input.sample),
    updatedAt: new Date().toISOString(),
  };
}

export async function registerContentRoutes(
  app: FastifyInstance,
  uploadDir = DEFAULT_UPLOAD_DIR,
): Promise<void> {
  await mkdir(uploadDir, { recursive: true });
  await app.register(async (scope) => {
    await scope.register(fastifyStatic, {
      root: uploadDir,
      prefix: "/uploads/",
      decorateReply: false,
      dotfiles: "deny",
      index: false,
      maxAge: "1y",
      immutable: true,
    });
  });

  app.get("/api/v1/content/stories", async () => {
    const rows = await app.db
      .select()
      .from(stories)
      .where(and(eq(stories.status, "published"), isNull(stories.deletedAt)));
    return okEnvelope(rows.map((row) => toStoryPublic(row)));
  });

  app.get("/api/v1/content/stories/:id", async (request) => {
    const id = (request.params as { id: string }).id;
    const [row] = await app.db
      .select()
      .from(stories)
      .where(and(eq(stories.id, id), eq(stories.status, "published"), isNull(stories.deletedAt)))
      .limit(1);
    if (!row) throw new AppError(404, "NOT_FOUND", "Story not found.");
    return okEnvelope(toStoryPublic(row));
  });

  app.get("/api/v1/content/expeditions", async () => {
    const rows = await app.db
      .select()
      .from(expeditions)
      .where(and(eq(expeditions.status, "published"), isNull(expeditions.deletedAt)));
    return okEnvelope(rows.map((row) => toExpeditionPublic(row)));
  });

  app.get("/api/v1/content/expeditions/:id", async (request) => {
    const id = (request.params as { id: string }).id;
    const [row] = await app.db
      .select()
      .from(expeditions)
      .where(and(eq(expeditions.id, id), eq(expeditions.status, "published"), isNull(expeditions.deletedAt)))
      .limit(1);
    if (!row) throw new AppError(404, "NOT_FOUND", "Expedition not found.");
    return okEnvelope(toExpeditionPublic(row));
  });

  app.get("/api/v1/content/journey-reports", async () => {
    const rows = await app.db
      .select()
      .from(journeyReports)
      .where(and(eq(journeyReports.status, "published"), isNull(journeyReports.deletedAt)));
    return okEnvelope(rows.map((row) => toJourneyReportPublic(row)));
  });

  app.get("/api/v1/content/journey-reports/:id", async (request) => {
    const id = (request.params as { id: string }).id;
    const [row] = await app.db
      .select()
      .from(journeyReports)
      .where(and(eq(journeyReports.id, id), eq(journeyReports.status, "published"), isNull(journeyReports.deletedAt)))
      .limit(1);
    if (!row) throw new AppError(404, "NOT_FOUND", "Journey report not found.");
    return okEnvelope(toJourneyReportPublic(row));
  });
}

export function registerAdminContentRoutes(
  scope: FastifyInstance,
  uploadDir = DEFAULT_UPLOAD_DIR,
): void {
  scope.get("/content/stories", async () => {
    const rows = await scope.db.select().from(stories).where(isNull(stories.deletedAt));
    return okEnvelope(rows.map((row) => toStoryPublic(row)));
  });

  scope.get("/content/stories/:id", async (request) => {
    const id = parseContentId(request);
    const [row] = await scope.db.select().from(stories).where(eq(stories.id, id)).limit(1);
    if (!row) throw notFound();
    return okEnvelope(toStoryPublic(row));
  });

  scope.post("/content/stories", ADMIN_ROUTE_OPTIONS, async (request) => {
    assertAdminCsrf(request, scope.env);
    const parsed = storySchema.safeParse(request.body);
    if (!parsed.success) throw validationErrorFromZod(parsed.error);
    const input = parsed.data;
    const id = input.id ?? randomUUID();
    await scope.db
      .insert(stories)
      .values({ id, createdAt: new Date().toISOString(), ...saveStoryValues(input) });
    await recordAuditLogEntry(scope.db, {
      tableName: "stories",
      recordId: id,
      action: "create_story",
      actor: scope.env.ADMIN_USERNAME,
      reason: auditReason(adminSessionOf(request).id),
    });
    return okEnvelope({ id, created: true });
  });

  scope.patch("/content/stories/:id", ADMIN_ROUTE_OPTIONS, async (request) => {
    assertAdminCsrf(request, scope.env);
    const id = parseContentId(request);
    const parsed = storySchema.partial().safeParse(request.body);
    if (!parsed.success) throw validationErrorFromZod(parsed.error);
    const [row] = await scope.db.select().from(stories).where(eq(stories.id, id)).limit(1);
    if (!row) throw notFound();
    const next = saveStoryValues(
      storySchema.parse({
        ...row,
        ...parsed.data,
        status: Object.hasOwn(request.body ?? {}, "status") ? parsed.data.status : row.status,
      }),
    );
    await scope.db.update(stories).set(next).where(eq(stories.id, id));
    await recordAuditLogEntry(scope.db, {
      tableName: "stories",
      recordId: id,
      action: "update_story",
      actor: scope.env.ADMIN_USERNAME,
      reason: auditReason(adminSessionOf(request).id),
    });
    return okEnvelope({ id, updated: true });
  });

  scope.patch("/content/stories/:id/status", ADMIN_ROUTE_OPTIONS, async (request) => {
    assertAdminCsrf(request, scope.env);
    const id = parseContentId(request);
    const parsed = statusBodySchema.safeParse(request.body);
    if (!parsed.success) throw validationErrorFromZod(parsed.error);
    await scope.db.update(stories).set({ status: parsed.data.status, updatedAt: new Date().toISOString() }).where(eq(stories.id, id));
    await recordAuditLogEntry(scope.db, {
      tableName: "stories",
      recordId: id,
      action: "update_story",
      actor: scope.env.ADMIN_USERNAME,
      reason: auditReason(adminSessionOf(request).id),
    });
    return okEnvelope({ id, status: parsed.data.status });
  });

  scope.delete("/content/stories/:id", ADMIN_ROUTE_OPTIONS, async (request) => {
    assertAdminCsrf(request, scope.env);
    const id = parseContentId(request);
    const [row] = await scope.db.select().from(stories).where(eq(stories.id, id)).limit(1);
    if (!row) throw notFound();
    await scope.db
      .update(stories)
      .set({ status: "archived", deletedAt: new Date().toISOString(), updatedAt: new Date().toISOString() })
      .where(eq(stories.id, id));
    await recordAuditLogEntry(scope.db, {
      tableName: "stories",
      recordId: id,
      action: "delete_story",
      actor: scope.env.ADMIN_USERNAME,
      reason: auditReason(adminSessionOf(request).id),
    });
    return okEnvelope({ id, deleted: true });
  });

  scope.get("/content/expeditions", async () => {
    const rows = await scope.db.select().from(expeditions).where(isNull(expeditions.deletedAt));
    return okEnvelope(rows.map((row) => toExpeditionPublic(row)));
  });

  scope.get("/content/expeditions/:id", async (request) => {
    const id = parseContentId(request);
    const [row] = await scope.db.select().from(expeditions).where(eq(expeditions.id, id)).limit(1);
    if (!row) throw notFound();
    return okEnvelope(toExpeditionPublic(row));
  });

  scope.post("/content/expeditions", ADMIN_ROUTE_OPTIONS, async (request) => {
    assertAdminCsrf(request, scope.env);
    const parsed = expeditionSchema.safeParse(request.body);
    if (!parsed.success) throw validationErrorFromZod(parsed.error);
    const input = parsed.data;
    const id = input.id ?? randomUUID();
    await scope.db
      .insert(expeditions)
      .values({ id, createdAt: new Date().toISOString(), ...saveExpeditionValues(input) });
    await recordAuditLogEntry(scope.db, {
      tableName: "expeditions",
      recordId: id,
      action: "create_expedition",
      actor: scope.env.ADMIN_USERNAME,
      reason: auditReason(adminSessionOf(request).id),
    });
    return okEnvelope({ id, created: true });
  });

  scope.patch("/content/expeditions/:id", ADMIN_ROUTE_OPTIONS, async (request) => {
    assertAdminCsrf(request, scope.env);
    const id = parseContentId(request);
    const parsed = expeditionSchema.partial().safeParse(request.body);
    if (!parsed.success) throw validationErrorFromZod(parsed.error);
    const [row] = await scope.db.select().from(expeditions).where(eq(expeditions.id, id)).limit(1);
    if (!row) throw notFound();
    const next = saveExpeditionValues(
      expeditionSchema.parse({
        ...row,
        ...parsed.data,
        status: Object.hasOwn(request.body ?? {}, "status") ? parsed.data.status : row.status,
      }),
    );
    await scope.db.update(expeditions).set(next).where(eq(expeditions.id, id));
    await recordAuditLogEntry(scope.db, {
      tableName: "expeditions",
      recordId: id,
      action: "update_expedition",
      actor: scope.env.ADMIN_USERNAME,
      reason: auditReason(adminSessionOf(request).id),
    });
    return okEnvelope({ id, updated: true });
  });

  scope.patch("/content/expeditions/:id/status", ADMIN_ROUTE_OPTIONS, async (request) => {
    assertAdminCsrf(request, scope.env);
    const id = parseContentId(request);
    const parsed = statusBodySchema.safeParse(request.body);
    if (!parsed.success) throw validationErrorFromZod(parsed.error);
    await scope.db.update(expeditions).set({ status: parsed.data.status, updatedAt: new Date().toISOString() }).where(eq(expeditions.id, id));
    await recordAuditLogEntry(scope.db, {
      tableName: "expeditions",
      recordId: id,
      action: "update_expedition",
      actor: scope.env.ADMIN_USERNAME,
      reason: auditReason(adminSessionOf(request).id),
    });
    return okEnvelope({ id, status: parsed.data.status });
  });

  scope.delete("/content/expeditions/:id", ADMIN_ROUTE_OPTIONS, async (request) => {
    assertAdminCsrf(request, scope.env);
    const id = parseContentId(request);
    const [row] = await scope.db.select().from(expeditions).where(eq(expeditions.id, id)).limit(1);
    if (!row) throw notFound();
    await scope.db.update(expeditions).set({ status: "archived", deletedAt: new Date().toISOString(), updatedAt: new Date().toISOString() }).where(eq(expeditions.id, id));
    await recordAuditLogEntry(scope.db, {
      tableName: "expeditions",
      recordId: id,
      action: "delete_expedition",
      actor: scope.env.ADMIN_USERNAME,
      reason: auditReason(adminSessionOf(request).id),
    });
    return okEnvelope({ id, deleted: true });
  });

  scope.get("/content/journey-reports", async () => {
    const rows = await scope.db.select().from(journeyReports).where(isNull(journeyReports.deletedAt));
    return okEnvelope(rows.map((row) => toJourneyReportPublic(row)));
  });

  scope.get("/content/journey-reports/:id", async (request) => {
    const id = parseContentId(request);
    const [row] = await scope.db.select().from(journeyReports).where(eq(journeyReports.id, id)).limit(1);
    if (!row) throw notFound();
    return okEnvelope(toJourneyReportPublic(row));
  });

  scope.post("/content/journey-reports", ADMIN_ROUTE_OPTIONS, async (request) => {
    assertAdminCsrf(request, scope.env);
    const parsed = journeyReportSchema.safeParse(request.body);
    if (!parsed.success) throw validationErrorFromZod(parsed.error);
    const input = parsed.data;
    const id = input.id ?? randomUUID();
    await scope.db
      .insert(journeyReports)
      .values({ id, createdAt: new Date().toISOString(), ...saveJourneyReportValues(input) });
    await recordAuditLogEntry(scope.db, {
      tableName: "journey_reports",
      recordId: id,
      action: "create_journey_report",
      actor: scope.env.ADMIN_USERNAME,
      reason: auditReason(adminSessionOf(request).id),
    });
    return okEnvelope({ id, created: true });
  });

  scope.patch("/content/journey-reports/:id", ADMIN_ROUTE_OPTIONS, async (request) => {
    assertAdminCsrf(request, scope.env);
    const id = parseContentId(request);
    const parsed = journeyReportSchema.partial().safeParse(request.body);
    if (!parsed.success) throw validationErrorFromZod(parsed.error);
    const [row] = await scope.db.select().from(journeyReports).where(eq(journeyReports.id, id)).limit(1);
    if (!row) throw notFound();
    const next = saveJourneyReportValues(
      journeyReportSchema.parse({
        ...row,
        ...parsed.data,
        status: Object.hasOwn(request.body ?? {}, "status") ? parsed.data.status : row.status,
      }),
    );
    await scope.db.update(journeyReports).set(next).where(eq(journeyReports.id, id));
    await recordAuditLogEntry(scope.db, {
      tableName: "journey_reports",
      recordId: id,
      action: "update_journey_report",
      actor: scope.env.ADMIN_USERNAME,
      reason: auditReason(adminSessionOf(request).id),
    });
    return okEnvelope({ id, updated: true });
  });

  scope.patch("/content/journey-reports/:id/status", ADMIN_ROUTE_OPTIONS, async (request) => {
    assertAdminCsrf(request, scope.env);
    const id = parseContentId(request);
    const parsed = statusBodySchema.safeParse(request.body);
    if (!parsed.success) throw validationErrorFromZod(parsed.error);
    await scope.db.update(journeyReports).set({ status: parsed.data.status, updatedAt: new Date().toISOString() }).where(eq(journeyReports.id, id));
    await recordAuditLogEntry(scope.db, {
      tableName: "journey_reports",
      recordId: id,
      action: "update_journey_report",
      actor: scope.env.ADMIN_USERNAME,
      reason: auditReason(adminSessionOf(request).id),
    });
    return okEnvelope({ id, status: parsed.data.status });
  });

  scope.delete("/content/journey-reports/:id", ADMIN_ROUTE_OPTIONS, async (request) => {
    assertAdminCsrf(request, scope.env);
    const id = parseContentId(request);
    const [row] = await scope.db.select().from(journeyReports).where(eq(journeyReports.id, id)).limit(1);
    if (!row) throw notFound();
    await scope.db.update(journeyReports).set({ status: "archived", deletedAt: new Date().toISOString(), updatedAt: new Date().toISOString() }).where(eq(journeyReports.id, id));
    await recordAuditLogEntry(scope.db, {
      tableName: "journey_reports",
      recordId: id,
      action: "delete_journey_report",
      actor: scope.env.ADMIN_USERNAME,
      reason: auditReason(adminSessionOf(request).id),
    });
    return okEnvelope({ id, deleted: true });
  });

  scope.post(
    "/content/images",
    { ...ADMIN_ROUTE_OPTIONS, bodyLimit: MAX_CONTENT_IMAGE_BYTES + 64 * 1024 },
    async (request) => {
    assertAdminCsrf(request, scope.env);
    const file = await request.file();
    if (!file || file.fieldname !== "image") {
      throw AppError.badRequest("Choose an image file to upload.");
    }

    const buffer = await file.toBuffer();
    const detected = await fileTypeFromBuffer(buffer);
    if (
      !detected ||
      !(detected.mime in IMAGE_TYPES) ||
      file.mimetype !== detected.mime
    ) {
      throw AppError.badRequest("Only JPEG, PNG, and WebP image files are supported.");
    }

    const extension = IMAGE_TYPES[detected.mime as keyof typeof IMAGE_TYPES];
    const filename = `${randomUUID()}.${extension}`;
    await writeFile(resolve(uploadDir, filename), buffer, { flag: "wx" });

    await recordAuditLogEntry(scope.db, {
      tableName: "content_images",
      recordId: filename,
      action: "upload_content_image",
      actor: scope.env.ADMIN_USERNAME,
      reason: auditReason(adminSessionOf(request).id),
    });
    return okEnvelope({
      image: `/uploads/${filename}`,
      contentType: detected.mime,
      size: buffer.byteLength,
    });
  });
}
