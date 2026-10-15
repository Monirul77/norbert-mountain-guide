import type { FastifyInstance } from "fastify";

import { buildApp } from "../../src/app.js";
import { parseEnv } from "../../src/config/env.js";
import { openDatabase, type DatabaseHandle } from "../../src/db/client.js";
import type { LlmClient } from "../../src/modules/chat/llm.js";
import { createFakeEmailTransport, type FakeEmailTransport } from "./fakeEmailTransport.js";

export interface TestAppOptions {
  /** Stub model client for chat route tests, so no test ever calls a provider. */
  llm?: LlmClient;
}

export interface TestApp {
  app: FastifyInstance;
  database: DatabaseHandle;
  email: FakeEmailTransport;
  close(): Promise<void>;
}

/**
 * A fully-wired app — real SQLite (in-memory, migrated), real validation,
 * real honeypot/rate-limit plugins — with only the email transport swapped
 * for an in-memory fake, so a form route's send() calls are deterministic
 * and inspectable without a real mail server.
 */
/**
 * A fixed, obviously-fake 32-byte key, base64-encoded — valid enough for
 * `MEDICAL_ENCRYPTION_KEY`'s format check to pass so waiver route tests can
 * exercise real encrypt/decrypt, but never meant for anything but tests.
 */
export const TEST_MEDICAL_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString("base64");

export async function buildTestApp(
  envOverrides: Record<string, string> = {},
  options: TestAppOptions = {},
): Promise<TestApp> {
  const env = parseEnv({
    NODE_ENV: "test",
    LOG_LEVEL: "silent",
    CORS_ALLOWED_ORIGINS: "http://localhost:3000",
    DATABASE_URL: ":memory:",
    GUIDE_EMAIL: "guide@example.at",
    MAIL_FROM: "Norbert Mountain Guide <no-reply@example.at>",
    MEDICAL_ENCRYPTION_KEY: TEST_MEDICAL_ENCRYPTION_KEY,
    ...envOverrides,
  });

  const database = openDatabase(":memory:");
  const email = createFakeEmailTransport();
  const app = await buildApp({
    env,
    database,
    migrate: true,
    emailTransport: email,
    ...(options.llm ? { llm: options.llm } : {}),
  });
  await app.ready();

  return {
    app,
    database,
    email,
    async close() {
      await app.close();
      database.close();
    },
  };
}
