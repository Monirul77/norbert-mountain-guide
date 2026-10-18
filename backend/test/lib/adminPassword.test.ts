/*
 * Admin password hashing.
 *
 * Two of these tests exist for reasons that are not obvious from the code:
 *
 *   - the `maxmem` case pins the exact parameter set (N=32768, r=8) that
 *     needs precisely Node's 32 MiB default and therefore throws unless
 *     `maxmem` is passed explicitly;
 *   - the malformed-hash cases pin that verification returns `false` rather
 *     than throwing, because the login route compares against a dummy hash
 *     for an unknown username and must not behave differently there.
 */
import { scrypt, type ScryptOptions } from "node:crypto";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";

import {
  hashAdminPassword,
  isAdminPasswordHash,
  parseAdminPasswordHash,
  passwordFingerprint,
  verifyAdminPassword,
} from "../../src/lib/adminPassword.js";

const PASSWORD = "a reasonably long passphrase";

/** Derives a key with explicit parameters, so a hash can be forged by hand. */
const derive = promisify(scrypt) as (
  password: string,
  salt: Buffer,
  keylen: number,
  options: ScryptOptions,
) => Promise<Buffer>;

describe("hashAdminPassword / verifyAdminPassword", () => {
  it("round-trips the correct password", async () => {
    const stored = await hashAdminPassword(PASSWORD);
    await expect(verifyAdminPassword(PASSWORD, stored)).resolves.toBe(true);
  });

  it("rejects the wrong password, including a one-character miss", async () => {
    const stored = await hashAdminPassword(PASSWORD);
    await expect(verifyAdminPassword("something else", stored)).resolves.toBe(false);
    await expect(verifyAdminPassword(`${PASSWORD} `, stored)).resolves.toBe(false);
    await expect(verifyAdminPassword("", stored)).resolves.toBe(false);
  });

  it("produces the documented format", async () => {
    const stored = await hashAdminPassword(PASSWORD);
    expect(stored).toMatch(/^scrypt\$\d+\$\d+\$\d+\$[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+$/);
  });

  it("salts each hash separately, so the same password hashes differently", async () => {
    const [a, b] = await Promise.all([hashAdminPassword(PASSWORD), hashAdminPassword(PASSWORD)]);
    expect(a).not.toBe(b);
    await expect(verifyAdminPassword(PASSWORD, a)).resolves.toBe(true);
    await expect(verifyAdminPassword(PASSWORD, b)).resolves.toBe(true);
  });

  it("returns false rather than throwing for a malformed stored hash", async () => {
    for (const bad of [
      "",
      "not-a-hash",
      "scrypt$16384$8$1$onlyfiveparts",
      "bcrypt$16384$8$1$c2FsdA==$aGFzaA==",
      "scrypt$0$8$1$c2FsdA==$aGFzaA==",
    ]) {
      await expect(verifyAdminPassword(PASSWORD, bad)).resolves.toBe(false);
    }
  });

  it("verifies a hash whose stored cost parameters differ from today's default", async () => {
    // Pinned literally: an old hash must keep working after the defaults move.
    const salt = Buffer.from("saltysaltysalt");
    const key = await derive("legacy password", salt, 32, {
      N: 1024,
      r: 8,
      p: 1,
      maxmem: 64 * 1024 * 1024,
    });
    const stored = `scrypt$1024$8$1$${salt.toString("base64")}$${key.toString("base64")}`;

    await expect(verifyAdminPassword("legacy password", stored)).resolves.toBe(true);
    await expect(verifyAdminPassword("wrong", stored)).resolves.toBe(false);
  });
});

describe("parseAdminPasswordHash", () => {
  it("accepts a freshly generated hash", async () => {
    const parsed = parseAdminPasswordHash(await hashAdminPassword(PASSWORD));
    expect(parsed.hash).toHaveLength(32);
    expect(parsed.salt.length).toBeGreaterThan(0);
    expect(parsed.N & (parsed.N - 1)).toBe(0);
  });

  it("rejects an N that is not a power of two", () => {
    expect(() => parseAdminPasswordHash("scrypt$16385$8$1$c2FsdA==$aGFzaA==")).toThrow(/power of two/);
  });

  it("rejects parameters that would demand an unreasonable amount of memory", () => {
    // 128 * 2^26 * 8 is 64 GiB. Without the ceiling this is an env-var OOM.
    expect(() => parseAdminPasswordHash(`scrypt$${2 ** 26}$8$1$c2FsdA==$aGFzaA==`)).toThrow(
      /ceiling/,
    );
  });

  it("rejects a hash that decodes to too few bytes", () => {
    expect(() => parseAdminPasswordHash("scrypt$16384$8$1$c2FsdA==$aGFzaA==")).toThrow(/bytes/);
  });

  it("isAdminPasswordHash mirrors it without throwing", async () => {
    expect(isAdminPasswordHash(await hashAdminPassword(PASSWORD))).toBe(true);
    expect(isAdminPasswordHash("nope")).toBe(false);
  });
});

/*
 * The parameter set that needs EXACTLY Node's default maxmem. If deriveKey
 * ever stops passing maxmem explicitly, this is the test that catches it —
 * and it catches it here rather than on a production login.
 */
describe("the 32 MiB maxmem boundary", () => {
  it("verifies a hash at N=32768, r=8, which needs exactly Node's default", async () => {
    const salt = Buffer.from("boundary-salt");
    const key = await derive("boundary", salt, 32, {
      N: 32_768,
      r: 8,
      p: 1,
      maxmem: 128 * 32_768 * 8 * 2,
    });

    const stored = `scrypt$32768$8$1$${salt.toString("base64")}$${key.toString("base64")}`;
    await expect(verifyAdminPassword("boundary", stored)).resolves.toBe(true);
  });
});

describe("passwordFingerprint", () => {
  it("is stable for one hash and different for another", async () => {
    const a = await hashAdminPassword(PASSWORD);
    const b = await hashAdminPassword("a different passphrase entirely");

    expect(passwordFingerprint(a)).toBe(passwordFingerprint(a));
    expect(passwordFingerprint(a)).not.toBe(passwordFingerprint(b));
  });

  it("does not leak the hash it was derived from", async () => {
    const stored = await hashAdminPassword(PASSWORD);
    const fingerprint = passwordFingerprint(stored);

    expect(fingerprint).toMatch(/^[0-9a-f]{16}$/);
    expect(stored).not.toContain(fingerprint);
  });
});
