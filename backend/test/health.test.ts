import { afterEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";

import { buildApp } from "../src/app.js";
import { parseEnv } from "../src/config/env.js";
import { type DatabaseHandle } from "../src/db/client.js";
import { TEST_DATABASE_URL, openTestDatabase } from "./helpers/testDatabase.js";

const testEnv = parseEnv({
  NODE_ENV: "test",
  LOG_LEVEL: "silent",
  CORS_ALLOWED_ORIGINS: "http://localhost:3000",
  DATABASE_URL: TEST_DATABASE_URL,
});

let app: FastifyInstance | undefined;
let database: DatabaseHandle | undefined;

async function createApp(): Promise<FastifyInstance> {
  database = await openTestDatabase();
  app = await buildApp({ env: testEnv, database, migrate: true });
  await app.ready();
  return app;
}

afterEach(async () => {
  await app?.close();
  await database?.close();
  app = undefined;
  database = undefined;
});

describe("lifecycle", () => {
  it("can be created and closed cleanly", async () => {
    const instance = await createApp();
    expect(instance.env.NODE_ENV).toBe("test");

    await instance.close();
    app = undefined;
  });
});

describe("GET /healthz", () => {
  it("returns 200 and the expected JSON", async () => {
    const instance = await createApp();

    const response = await instance.inject({ method: "GET", url: "/healthz" });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ ok: true, status: "healthy" });
  });
});

describe("GET /readyz", () => {
  it("returns 200 and reports PostgreSQL as reachable", async () => {
    const instance = await createApp();

    const response = await instance.inject({ method: "GET", url: "/readyz" });
    const body = response.json();

    expect(response.statusCode).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.checks.database.status).toBe("ok");
  });

  it("returns 503 when the database is unreachable", async () => {
    const instance = await createApp();

    // Close the pool out from under the app to simulate a dead database.
    await database?.close();

    const response = await instance.inject({ method: "GET", url: "/readyz" });
    const body = response.json();

    expect(response.statusCode).toBe(503);
    expect(body.ok).toBe(false);
    expect(body.checks.database.status).toBe("error");
  });
});

describe("error handling", () => {
  it("returns the standard error envelope for an unknown route", async () => {
    const instance = await createApp();

    const response = await instance.inject({ method: "GET", url: "/nope" });
    const body = response.json();

    expect(response.statusCode).toBe(404);
    expect(body.ok).toBe(false);
    expect(body.error.code).toBe("NOT_FOUND");
    expect(typeof body.requestId).toBe("string");
  });
});

describe("env validation", () => {
  it("fails fast with a readable message on a bad value", () => {
    expect(() => parseEnv({ PORT: "not-a-port" })).toThrow(/PORT/);
  });

  it("rejects an origin with a trailing slash", () => {
    expect(() => parseEnv({ CORS_ALLOWED_ORIGINS: "http://localhost:3000/" })).toThrow(
      /bare origin/,
    );
  });

  describe("production fail-fast checks", () => {
    /** Otherwise-valid production config, so each test below isolates exactly one problem. */
    function validProductionEnv(overrides: Record<string, string> = {}) {
      return {
        NODE_ENV: "production",
        CORS_ALLOWED_ORIGINS: "https://norbertmountainguide.at",
        EMAIL_TRANSPORT: "smtp",
        MAIL_HOST: "smtp.example.at",
        MAIL_FROM: "Norbert Mountain Guide <no-reply@norbertmountainguide.at>",
        GUIDE_EMAIL: "norbert@norbertmountainguide.at",
        MEDICAL_ENCRYPTION_KEY: Buffer.alloc(32, 1).toString("base64"),
        ...overrides,
      };
    }

    it("accepts a fully configured production environment", () => {
      expect(() => parseEnv(validProductionEnv())).not.toThrow();
    });

    it("rejects EMAIL_TRANSPORT=console in production — it never sends anything", () => {
      expect(() => parseEnv(validProductionEnv({ EMAIL_TRANSPORT: "console" }))).toThrow(
        /EMAIL_TRANSPORT.*never sends/i,
      );
    });

    it("rejects EMAIL_TRANSPORT=disabled in production — it never sends anything either", () => {
      expect(() => parseEnv(validProductionEnv({ EMAIL_TRANSPORT: "disabled" }))).toThrow(
        /EMAIL_TRANSPORT.*never sends/i,
      );
    });

    it("rejects a missing MEDICAL_ENCRYPTION_KEY", () => {
      const { MEDICAL_ENCRYPTION_KEY: _omit, ...rest } = validProductionEnv();
      expect(() => parseEnv(rest)).toThrow(/MEDICAL_ENCRYPTION_KEY/);
    });
  });
});
