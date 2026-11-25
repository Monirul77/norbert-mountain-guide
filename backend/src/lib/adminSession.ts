/*
 * Server-side admin sessions.
 *
 * The cookie carries a 32-byte random token; `admin_sessions` stores only its
 * SHA-256. A dump of the database therefore yields nothing presentable as a
 * session, and the only copy of the token lives in the operator's browser.
 *
 * A session is valid only while ALL FOUR of these hold:
 *
 *   now < expires_at                       absolute cap
 *   now < last_seen_at + idle              idle timeout
 *   revoked_at IS NULL                     not logged out
 *   password_fingerprint == current        password has not been rotated
 *
 * `touchSession` moves `last_seen_at` and NOTHING else. Sliding `expires_at`
 * alongside it would quietly turn the absolute cap into "valid forever as
 * long as the tab stays open", which is the exact failure the cap exists to
 * prevent.
 *
 * Every timestamp is an ISO-8601 UTC string, written the same way as every
 * other table in this schema, so `<` on text is a correct chronological
 * comparison. Mixing in epoch integers here would produce comparisons that
 * silently never fire.
 */
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { and, eq, isNull, lt, sql } from "drizzle-orm";

import type { Database_ } from "../db/client.js";
import { adminSessions, type AdminSession } from "../db/schema.js";

/** 256 bits of entropy — not guessable, and not worth rate-limiting against. */
const TOKEN_LENGTH_BYTES = 32;

const MINUTE_MS = 60_000;

/** What a caller needs to set the cookie. The token is returned exactly once. */
export interface CreatedSession {
  id: string;
  /** Plaintext token for the cookie. Never stored, never logged. */
  token: string;
  expiresAt: string;
}

export interface CreateSessionInput {
  passwordFingerprint: string;
  ttlMinutes: number;
  ip?: string | null;
  userAgent?: string | null;
  /** Injectable for tests; defaults to the wall clock. */
  now?: Date;
}

export interface FindSessionInput {
  token: string;
  passwordFingerprint: string;
  idleMinutes: number;
  now?: Date;
}

function iso(date: Date): string {
  return date.toISOString();
}

function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * MINUTE_MS);
}

/** SHA-256 (hex) of a session token — the only form that reaches the database. */
export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export function generateSessionToken(): string {
  return randomBytes(TOKEN_LENGTH_BYTES).toString("base64url");
}

export async function createSession(
  db: Database_,
  input: CreateSessionInput,
): Promise<CreatedSession> {
  const now = input.now ?? new Date();
  const token = generateSessionToken();
  const id = randomUUID();
  const expiresAt = iso(addMinutes(now, input.ttlMinutes));

  await db.insert(adminSessions)
    .values({
      id,
      tokenSha256: hashSessionToken(token),
      passwordFingerprint: input.passwordFingerprint,
      createdAt: iso(now),
      expiresAt,
      lastSeenAt: iso(now),
      ip: input.ip ?? null,
      userAgent: input.userAgent ?? null,
    });

  return { id, token, expiresAt };
}

/**
 * Returns the session row for `token` if it is currently valid, else
 * undefined. Deliberately returns no reason: the caller answers 401 either
 * way, and a differentiated response would tell an attacker whether a token
 * was ever real.
 */
export async function findValidSession(
  db: Database_,
  input: FindSessionInput,
): Promise<AdminSession | undefined> {
  const now = input.now ?? new Date();
  const nowIso = iso(now);

  const [row] = await db
    .select()
    .from(adminSessions)
    .where(eq(adminSessions.tokenSha256, hashSessionToken(input.token)))
    .limit(1);

  if (!row) return undefined;
  if (row.revokedAt !== null) return undefined;
  if (row.expiresAt <= nowIso) return undefined;
  if (iso(addMinutes(new Date(row.lastSeenAt), input.idleMinutes)) <= nowIso) return undefined;
  // Not timing-sensitive: reaching this line already required presenting a
  // valid 256-bit token, and the fingerprint is derived from a value the
  // process holds in full.
  if (row.passwordFingerprint !== input.passwordFingerprint) return undefined;

  return row;
}

/**
 * Records activity on a session. Updates `last_seen_at` ONLY — see this
 * module's docblock on why `expires_at` must never move.
 */
export async function touchSession(
  db: Database_,
  sessionId: string,
  now: Date = new Date(),
): Promise<void> {
  await db
    .update(adminSessions)
    .set({ lastSeenAt: iso(now) })
    .where(eq(adminSessions.id, sessionId));
}

/** Logout. Idempotent: an already-revoked session keeps its original time. */
export async function revokeSession(
  db: Database_,
  sessionId: string,
  now: Date = new Date(),
): Promise<void> {
  await db
    .update(adminSessions)
    .set({ revokedAt: iso(now) })
    .where(and(eq(adminSessions.id, sessionId), isNull(adminSessions.revokedAt)));
}

/**
 * Revokes whatever session a token names, valid or not, and reports its id.
 *
 * Logout uses this rather than `findValidSession`: a session that has already
 * idled out still has a row, and leaving it un-revoked would mean "log out"
 * sometimes did nothing at all. Returns undefined when the token matches no
 * row, which is what a stale or forged cookie looks like.
 */
export async function revokeSessionByToken(
  db: Database_,
  token: string,
  now: Date = new Date(),
): Promise<string | undefined> {
  const [row] = await db
    .select({ id: adminSessions.id })
    .from(adminSessions)
    .where(eq(adminSessions.tokenSha256, hashSessionToken(token)))
    .limit(1);

  if (!row) return undefined;

  await revokeSession(db, row.id, now);
  return row.id;
}

/**
 * Revokes every live session. There is one account, so a successful login
 * calls this first: the portal holds at most one active session, and an
 * unnoticed stolen cookie dies the next time the real operator signs in.
 */
export async function revokeAllSessions(db: Database_, now: Date = new Date()): Promise<number> {
  const result = await db
    .update(adminSessions)
    .set({ revokedAt: iso(now) })
    .where(isNull(adminSessions.revokedAt));
  return result.rowCount ?? 0;
}

/**
 * Deletes sessions past their absolute expiry. Called on each successful
 * login rather than from a timer — the table only grows on login, so that is
 * exactly often enough, and it keeps the process free of background work.
 *
 * `admin_sessions` is ordinary mutable state: unlike `waivers` and
 * `audit_log` it carries no append-only trigger, so this DELETE is allowed.
 */
export async function pruneExpiredSessions(
  db: Database_,
  now: Date = new Date(),
): Promise<number> {
  const result = await db.delete(adminSessions).where(lt(adminSessions.expiresAt, iso(now)));
  return result.rowCount ?? 0;
}

/** Count of sessions currently stored, expired or not. Used by tests. */
export async function countSessions(db: Database_): Promise<number> {
  const [row] = await db.select({ n: sql<number>`count(*)::int` }).from(adminSessions);
  return row?.n ?? 0;
}
