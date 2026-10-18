/*
 * Failed-login bookkeeping for the admin portal.
 *
 * This exists because `@fastify/rate-limit` keeps its counters in memory:
 * restart the process and every attacker starts again from zero. On a free
 * hosting tier that spins down when idle, "restart the process" is something
 * anyone can cause by waiting. These rows survive that.
 *
 * Deliberately NOT written to `audit_log`. That table forbids DELETE (see
 * drizzle/0001_waiver_append_only.sql), so one row per failed attempt would
 * hand any passer-by a way to grow the database permanently. Only a lockout
 * *event* — bounded, one row per lockout — reaches the audit trail; the raw
 * attempts live here, where they can be pruned.
 */
import { randomUUID } from "node:crypto";
import { and, eq, gte, lt, sql } from "drizzle-orm";

import type { Database_ } from "../db/client.js";
import { adminLoginAttempts } from "../db/schema.js";

const MINUTE_MS = 60_000;

/** How long a failed attempt counts against its IP. Matches ADMIN_LOGIN_RATE_LIMIT. */
export const LOGIN_ATTEMPT_WINDOW_MINUTES = 15;

/** Attempts within the window before the IP is locked out. */
export const LOGIN_ATTEMPT_LIMIT = 5;

function windowStart(now: Date): string {
  return new Date(now.getTime() - LOGIN_ATTEMPT_WINDOW_MINUTES * MINUTE_MS).toISOString();
}

export function recordLoginAttempt(db: Database_, ip: string, now: Date = new Date()): void {
  db.insert(adminLoginAttempts)
    .values({ id: randomUUID(), at: now.toISOString(), ip })
    .run();
}

/** Failed attempts from `ip` still inside the window. */
export function countRecentLoginAttempts(db: Database_, ip: string, now: Date = new Date()): number {
  const row = db
    .select({ n: sql<number>`count(*)` })
    .from(adminLoginAttempts)
    .where(and(eq(adminLoginAttempts.ip, ip), gte(adminLoginAttempts.at, windowStart(now))))
    .get();
  return row?.n ?? 0;
}

/** Clears an IP's history. Called on a successful login — the person is who they said. */
export function clearLoginAttempts(db: Database_, ip: string): number {
  return db.delete(adminLoginAttempts).where(eq(adminLoginAttempts.ip, ip)).run().changes;
}

/**
 * Drops attempts older than the window, for every IP. Run alongside the
 * session prune on each successful login, so the table stays bounded without
 * a timer.
 */
export function pruneLoginAttempts(db: Database_, now: Date = new Date()): number {
  return db.delete(adminLoginAttempts).where(lt(adminLoginAttempts.at, windowStart(now))).run()
    .changes;
}
