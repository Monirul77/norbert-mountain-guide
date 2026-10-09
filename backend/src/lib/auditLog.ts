/*
 * Writes an entry to the append-only `audit_log` table (immutable — see
 * drizzle/0001_waiver_append_only.sql). Used by the operator CLIs whenever
 * they decrypt or erase a waiver's medical data; nothing in the HTTP request
 * path writes here.
 */
import { randomUUID } from "node:crypto";

import type { Database_ } from "../db/client.js";
import { auditLog, type NewAuditLogEntry } from "../db/schema.js";

export function recordAuditLogEntry(
  db: Database_,
  entry: Omit<NewAuditLogEntry, "id" | "at">,
): void {
  db.insert(auditLog)
    .values({ id: randomUUID(), ...entry })
    .run();
}
