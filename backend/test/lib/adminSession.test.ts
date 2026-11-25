/*
 * Admin session lifecycle, against a real migrated PostgreSQL schema.
 *
 * Every test drives time explicitly rather than waiting, so the absolute cap
 * and the idle window are checked at their exact boundaries instead of
 * approximately.
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { adminSessions } from "../../src/db/schema.js";
import { createTestDatabase, type TestDatabase } from "../helpers/testDatabase.js";
import {
  countSessions,
  createSession,
  findValidSession,
  generateSessionToken,
  hashSessionToken,
  pruneExpiredSessions,
  revokeAllSessions,
  revokeSession,
  touchSession,
} from "../../src/lib/adminSession.js";

const FINGERPRINT = "0123456789abcdef";
const TTL = 720;
const IDLE = 60;

const T0 = new Date("2026-10-18T09:00:00.000Z");

function at(minutesAfterT0: number): Date {
  return new Date(T0.getTime() + minutesAfterT0 * 60_000);
}

let database: TestDatabase;
let handle: TestDatabase["handle"];

beforeEach(async () => {
  database = await createTestDatabase();
  handle = database.handle;
});

afterEach(async () => {
  await database.close();
});

/** The single `admin_sessions` row, for the tests that expect exactly one. */
async function onlySessionRow() {
  const [row] = await handle.db.select().from(adminSessions).limit(1);
  return row;
}

function newSession(now = T0) {
  return createSession(handle.db, {
    passwordFingerprint: FINGERPRINT,
    ttlMinutes: TTL,
    ip: "203.0.113.9",
    userAgent: "vitest",
    now,
  });
}

function find(token: string, now: Date) {
  return findValidSession(handle.db, {
    token,
    passwordFingerprint: FINGERPRINT,
    idleMinutes: IDLE,
    now,
  });
}

describe("token storage", () => {
  it("never stores the token itself, only its SHA-256", async () => {
    const { token } = await newSession();

    const row = await onlySessionRow();
    expect(row?.tokenSha256).toBe(hashSessionToken(token));
    expect(row?.tokenSha256).not.toBe(token);
    expect(JSON.stringify(row)).not.toContain(token);
  });

  it("issues a distinct high-entropy token each time", async () => {
    const tokens = new Set(Array.from({ length: 50 }, () => generateSessionToken()));
    expect(tokens.size).toBe(50);
    for (const token of tokens) {
      // 32 random bytes, base64url-encoded.
      expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    }
  });

  it("finds a session by its token and not by anything else", async () => {
    const { token, id } = await newSession();

    expect((await find(token, at(1)))?.id).toBe(id);
    expect(await find(generateSessionToken(), at(1))).toBeUndefined();
    expect(await find(hashSessionToken(token), at(1))).toBeUndefined();
  });
});

describe("the absolute expiry", () => {
  it("rejects the session once expires_at is reached", async () => {
    const { token, id } = await newSession();
    // Keep the idle window open, so the absolute cap is what is under test.
    await touchSession(handle.db, id, at(TTL - 10));

    expect(await find(token, at(TTL - 1))).toBeDefined();
    expect(await find(token, at(TTL))).toBeUndefined();
    expect(await find(token, at(TTL + 1))).toBeUndefined();
  });

  /*
   * The point of the whole design: a session kept alive by constant activity
   * must still die at the absolute cap. If touchSession ever starts moving
   * expires_at too, this is what fails.
   */
  it("is never extended by activity, however continuous", async () => {
    const { token, id, expiresAt } = await newSession();

    for (let minute = 30; minute < TTL; minute += 30) {
      expect(await find(token, at(minute)), `session died early at minute ${minute}`).toBeDefined();
      await touchSession(handle.db, id, at(minute));
    }

    expect((await onlySessionRow())?.expiresAt).toBe(expiresAt);
    expect(await find(token, at(TTL))).toBeUndefined();
  });
});

describe("the idle timeout", () => {
  it("rejects the session once the idle window has elapsed", async () => {
    const { token } = await newSession();

    expect(await find(token, at(IDLE - 1))).toBeDefined();
    expect(await find(token, at(IDLE))).toBeUndefined();
  });

  it("is refreshed by touchSession, and only by touchSession", async () => {
    const { token, id } = await newSession();

    await touchSession(handle.db, id, at(50));
    expect(await find(token, at(100))).toBeDefined();
    expect(await find(token, at(110))).toBeUndefined();
  });
});

describe("revocation", () => {
  it("rejects a revoked session immediately", async () => {
    const { token, id } = await newSession();

    expect(await find(token, at(1))).toBeDefined();
    await revokeSession(handle.db, id, at(1));
    expect(await find(token, at(1))).toBeUndefined();
  });

  it("keeps the original revocation time when revoked twice", async () => {
    const { id } = await newSession();

    await revokeSession(handle.db, id, at(1));
    const first = (await onlySessionRow())?.revokedAt;
    await revokeSession(handle.db, id, at(5));

    expect((await onlySessionRow())?.revokedAt).toBe(first);
  });

  it("revokeAllSessions ends every live session and reports how many", async () => {
    const a = await newSession();
    const b = await newSession(at(1));
    const c = await newSession(at(2));
    await revokeSession(handle.db, c.id, at(3));

    expect(await revokeAllSessions(handle.db, at(4))).toBe(2);
    expect(await find(a.token, at(5))).toBeUndefined();
    expect(await find(b.token, at(5))).toBeUndefined();
  });
});

describe("password rotation", () => {
  it("invalidates a session whose password_fingerprint no longer matches", async () => {
    const { token } = await newSession();

    expect(await find(token, at(1))).toBeDefined();
    expect(
      await findValidSession(handle.db, {
        token,
        passwordFingerprint: "fedcba9876543210",
        idleMinutes: IDLE,
        now: at(1),
      }),
    ).toBeUndefined();
  });
});

describe("pruning", () => {
  it("deletes only sessions past their absolute expiry", async () => {
    await newSession(); // expires at T0 + 720
    const live = await newSession(at(600)); // expires at T0 + 1320

    expect(await pruneExpiredSessions(handle.db, at(TTL + 1))).toBe(1);
    expect(await countSessions(handle.db)).toBe(1);
    expect((await onlySessionRow())?.id).toBe(live.id);
  });

  it("is a no-op when nothing has expired", async () => {
    await newSession();
    expect(await pruneExpiredSessions(handle.db, at(1))).toBe(0);
    expect(await countSessions(handle.db)).toBe(1);
  });

  /*
   * admin_sessions carries no append-only trigger, unlike waivers and
   * audit_log. If one were ever added, DELETE would start aborting and this
   * is where that would surface.
   */
  it("is allowed to delete at all", async () => {
    await newSession();
    await expect(pruneExpiredSessions(handle.db, at(TTL + 1))).resolves.not.toThrow();
    expect(await countSessions(handle.db)).toBe(0);
  });
});
