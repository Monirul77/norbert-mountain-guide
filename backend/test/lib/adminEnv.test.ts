/*
 * The ADMIN_* half of the environment schema.
 *
 * These checks exist so a misconfigured portal fails at boot rather than on
 * the operator's first login, which is the only moment anyone would otherwise
 * find out — and the worst possible moment to find out.
 */
import { describe, expect, it } from "vitest";

import { parseEnv } from "../../src/config/env.js";
import { hashAdminPassword } from "../../src/lib/adminPassword.js";

const BASE = {
  NODE_ENV: "test",
  LOG_LEVEL: "silent",
  CORS_ALLOWED_ORIGINS: "http://localhost:3000",
  DATABASE_URL: "postgres://postgres:postgres@localhost:5432/norbert_test",
} as const;

/** Everything a production env needs so only the ADMIN_* bits are under test. */
const PRODUCTION_BASE = {
  NODE_ENV: "production",
  LOG_LEVEL: "info",
  CORS_ALLOWED_ORIGINS: "https://example.at",
  DATABASE_URL: "postgres://norbert:secret@db.example.at:5432/norbert",
  EMAIL_TRANSPORT: "smtp",
  MAIL_HOST: "smtp.example.at",
  MAIL_FROM: "Norbert <no-reply@example.at>",
  GUIDE_EMAIL: "guide@example.at",
  MEDICAL_ENCRYPTION_KEY: Buffer.alloc(32, 7).toString("base64"),
  TRUST_PROXY: "loopback, linklocal, uniquelocal",
} as const;

function expectRejected(source: Record<string, string>): string {
  let message = "";
  try {
    parseEnv(source);
  } catch (error) {
    message = error instanceof Error ? error.message : String(error);
  }
  expect(message, "expected this configuration to be rejected").not.toBe("");
  return message;
}

describe("admin defaults", () => {
  it("leaves the portal off, so an unconfigured deployment exposes nothing", () => {
    const env = parseEnv({ ...BASE });
    expect(env.ADMIN_ENABLED).toBe(false);
    expect(env.ADMIN_PASSWORD_HASH).toBeUndefined();
    expect(env.ADMIN_ORIGIN).toBeUndefined();
    expect(env.ADMIN_USERNAME).toBe("admin");
    expect(env.ADMIN_SESSION_TTL_MINUTES).toBe(720);
    expect(env.ADMIN_SESSION_IDLE_MINUTES).toBe(60);
  });
});

describe("ADMIN_PASSWORD_HASH", () => {
  it("accepts a hash from the operator CLI", async () => {
    const hash = await hashAdminPassword("a reasonably long passphrase");
    expect(parseEnv({ ...BASE, ADMIN_PASSWORD_HASH: hash }).ADMIN_PASSWORD_HASH).toBe(hash);
  });

  // Checked even outside production, unlike CHAT_ENABLED's precedent: a
  // developer should get a boot error, not a confusing failed login.
  it.each([
    "hunter2",
    "scrypt$16384$8$1$truncated",
    "scrypt$16385$8$1$c2FsdA==$" + Buffer.alloc(32).toString("base64"),
  ])("rejects %o in any environment", (value) => {
    expect(expectRejected({ ...BASE, ADMIN_PASSWORD_HASH: value })).toContain(
      "ADMIN_PASSWORD_HASH",
    );
  });

  it("rejects a hash whose cost parameters would exhaust memory", () => {
    const absurd = `scrypt$${2 ** 26}$8$1$c2FsdA==$${Buffer.alloc(32).toString("base64")}`;
    expect(expectRejected({ ...BASE, ADMIN_PASSWORD_HASH: absurd })).toContain(
      "ADMIN_PASSWORD_HASH",
    );
  });
});

describe("ADMIN_ORIGIN", () => {
  it("accepts a bare origin", () => {
    expect(parseEnv({ ...BASE, ADMIN_ORIGIN: "https://api.example.at" }).ADMIN_ORIGIN).toBe(
      "https://api.example.at",
    );
  });

  it.each(["https://api.example.at/", "https://api.example.at/admin", "example.at"])(
    "rejects %o",
    (value) => {
      expect(expectRejected({ ...BASE, ADMIN_ORIGIN: value })).toContain("ADMIN_ORIGIN");
    },
  );
});

describe("session windows", () => {
  it("rejects an idle window longer than the absolute lifetime", () => {
    const message = expectRejected({
      ...BASE,
      ADMIN_SESSION_TTL_MINUTES: "60",
      ADMIN_SESSION_IDLE_MINUTES: "120",
    });
    expect(message).toContain("ADMIN_SESSION_IDLE_MINUTES");
    expect(message).toMatch(/never fires/);
  });

  it("accepts them being equal", () => {
    expect(() =>
      parseEnv({ ...BASE, ADMIN_SESSION_TTL_MINUTES: "60", ADMIN_SESSION_IDLE_MINUTES: "60" }),
    ).not.toThrow();
  });
});

describe("fail-fast when ADMIN_ENABLED is true", () => {
  /*
   * Checked in every environment, not just production: without either of
   * these the portal boots fine and then fails every login with an
   * unexplained 401 or 403.
   */
  it("requires a password hash outside production too", () => {
    expect(
      expectRejected({ ...BASE, ADMIN_ENABLED: "true", ADMIN_ORIGIN: "http://localhost:4000" }),
    ).toContain("ADMIN_PASSWORD_HASH");
  });

  it("requires an origin outside production too", async () => {
    expect(
      expectRejected({
        ...BASE,
        ADMIN_ENABLED: "true",
        ADMIN_PASSWORD_HASH: await hashAdminPassword("a reasonably long passphrase"),
      }),
    ).toContain("ADMIN_ORIGIN");
  });

  it("accepts a complete development configuration", async () => {
    const hash = await hashAdminPassword("a reasonably long passphrase");
    expect(() =>
      parseEnv({
        ...BASE,
        ADMIN_ENABLED: "true",
        ADMIN_PASSWORD_HASH: hash,
        ADMIN_ORIGIN: "http://localhost:4000",
      }),
    ).not.toThrow();
  });
});

describe("production fail-fast when ADMIN_ENABLED is true", () => {
  it("passes with a complete configuration", async () => {
    const env = parseEnv({
      ...PRODUCTION_BASE,
      ADMIN_ENABLED: "true",
      ADMIN_PASSWORD_HASH: await hashAdminPassword("a reasonably long passphrase"),
      ADMIN_ORIGIN: "https://api.example.at",
    });
    expect(env.ADMIN_ENABLED).toBe(true);
  });

  it("requires a password hash", () => {
    expect(
      expectRejected({
        ...PRODUCTION_BASE,
        ADMIN_ENABLED: "true",
        ADMIN_ORIGIN: "https://api.example.at",
      }),
    ).toContain("ADMIN_PASSWORD_HASH");
  });

  it("requires an explicit origin for the CSRF check", async () => {
    expect(
      expectRejected({
        ...PRODUCTION_BASE,
        ADMIN_ENABLED: "true",
        ADMIN_PASSWORD_HASH: await hashAdminPassword("a reasonably long passphrase"),
      }),
    ).toContain("ADMIN_ORIGIN");
  });

  /*
   * Without a trusted proxy configuration every request behind Render shares
   * one `request.ip`, so the login throttle would be a single global bucket —
   * useless against brute force and trivial to self-DoS.
   */
  it("requires TRUST_PROXY not to be false", async () => {
    const message = expectRejected({
      ...PRODUCTION_BASE,
      TRUST_PROXY: "false",
      ADMIN_ENABLED: "true",
      ADMIN_PASSWORD_HASH: await hashAdminPassword("a reasonably long passphrase"),
      ADMIN_ORIGIN: "https://api.example.at",
    });
    expect(message).toContain("TRUST_PROXY");
    expect(message).toMatch(/single global bucket/);
  });

  it("leaves a production deployment with the portal off alone", () => {
    expect(() => parseEnv({ ...PRODUCTION_BASE })).not.toThrow();
  });
});
