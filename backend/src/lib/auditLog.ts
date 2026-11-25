/*
 * Writes an entry to the append-only `audit_log` table (immutable — see
 * drizzle/0001_waiver_append_only.sql, which blocks both DELETE and UPDATE).
 *
 * Written by the operator CLIs when they decrypt or erase a waiver's medical
 * data, and by the admin portal for privileged reads and audited content or
 * testimonial changes. The public form routes never write here.
 *
 * Because rows can never be removed or amended, two things follow and are
 * worth stating where every caller will see them:
 *
 *   - A MISSPELLED ACTION IS PERMANENT. Hence `AUDIT_ACTIONS` below: the
 *     vocabulary is fixed in one place and typo-checked by the compiler.
 *   - ANYTHING WRITTEN AT REQUEST RATE GROWS THE DATABASE FOREVER. Admin
 *     callers must bound what they record — per privileged read, never per
 *     list page; one row per lockout, never one per failed attempt.
 */
import { randomUUID } from "node:crypto";

import type { Database_ } from "../db/client.js";
import { auditLog, type NewAuditLogEntry } from "../db/schema.js";

/**
 * Every action name this codebase may write. Extend it deliberately — a value
 * that reaches the table cannot be corrected afterwards, so a second spelling
 * of an existing action is a permanent split in the trail.
 */
export const AUDIT_ACTIONS = [
  // Operator CLIs (src/scripts/).
  "decrypt_medical",
  "erase_medical",
  // Admin portal — authentication.
  "admin_login",
  "admin_logout",
  "admin_login_locked_out",
  // Admin portal — privileged reads.
  "view_waiver",
  "download_waiver_pdf",
  // Admin portal — content management.
  "create_story",
  "update_story",
  "delete_story",
  "create_expedition",
  "update_expedition",
  "delete_expedition",
  "create_journey_report",
  "update_journey_report",
  "delete_journey_report",
  "upload_content_image",
  // Admin portal — testimonial publishing.
  "publish_testimonial",
  "unpublish_testimonial",
] as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export async function recordAuditLogEntry(
  db: Database_,
  entry: Omit<NewAuditLogEntry, "id" | "at" | "action"> & { action: AuditAction },
): Promise<void> {
  await db.insert(auditLog).values({ id: randomUUID(), ...entry });
}
