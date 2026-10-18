/*
 * Wire schemas for the admin routes.
 *
 * Unlike the public form schemas in `src/modules/*`, a failure here never
 * produces `fieldErrors`. The login route answers one flat message for every
 * rejection — see admin.routes.ts — so telling the caller *which* field was
 * wrong would undo that; the read endpoints answer an authenticated operator,
 * so theirs says plainly what was wrong with the query.
 */
import { z } from "zod";

/**
 * Both fields are length-capped rather than merely required. The password cap
 * is the interesting one: scrypt hashes whatever it is given, and the body
 * limit alone would allow a 32 KB "password" on every attempt.
 */
export const adminLoginSchema = z.object({
  username: z.string().min(1).max(200),
  password: z.string().min(1).max(1024),
});

export type AdminLoginBody = z.infer<typeof adminLoginSchema>;

/**
 * Hard ceiling on a page, not merely a default. `pdf_bytes` and the encrypted
 * medical columns are already excluded by projection, but an uncapped
 * `pageSize` would still let one request pull the whole table into memory and
 * into a single response.
 */
export const MAX_PAGE_SIZE = 100;
const DEFAULT_PAGE_SIZE = 25;

/** The same `YYYY-MM-DD` shape `optionalDateString` accepts in src/lib/normalize.ts. */
const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "must be a YYYY-MM-DD date");

/** "true"/"false" as a query string carries them. Absent means "no filter". */
const booleanFilter = z.enum(["true", "false"]).optional();

/**
 * The query every list endpoint accepts.
 *
 * `sort` is validated here only for length and shape — which column it may
 * name is decided per table against an allowlist in admin.read.routes.ts, and
 * resolved by map lookup. No part of it is ever interpolated into SQL.
 */
export const adminListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
  q: z.string().max(200).optional(),
  sort: z.string().max(40).optional(),
  dir: z.enum(["asc", "desc"]).default("desc"),
  from: dateOnly.optional(),
  to: dateOnly.optional(),
});

export type AdminListQuery = z.infer<typeof adminListQuerySchema>;

export const registrationListQuerySchema = adminListQuerySchema.extend({
  consent: booleanFilter,
});

export const feedbackListQuerySchema = adminListQuerySchema.extend({
  rating: z.string().max(40).optional(),
  testimonialConsent: booleanFilter,
  published: booleanFilter,
});

export const waiverListQuerySchema = adminListQuerySchema.extend({
  medicalPresent: booleanFilter,
});

export const auditListQuerySchema = adminListQuerySchema.extend({
  action: z.string().max(60).optional(),
});

/**
 * Every record this API addresses is keyed by a v4 UUID generated in the
 * application, so anything else is a malformed request rather than a missing
 * row — and validating the shape here is also what makes it safe to put the
 * id straight into a `Content-Disposition` filename.
 */
export const adminIdParamSchema = z.object({ id: z.uuid() });
