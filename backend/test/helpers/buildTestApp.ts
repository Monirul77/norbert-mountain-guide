import type { FastifyInstance } from "fastify";

import { buildApp } from "../../src/app.js";
import { hashAdminPassword } from "../../src/lib/adminPassword.js";
import { adminCookieName, ADMIN_REQUEST_HEADER } from "../../src/modules/admin/admin.auth.js";
import { parseEnv } from "../../src/config/env.js";
import { openDatabase, type DatabaseHandle } from "../../src/db/client.js";
import { TEST_DATABASE_URL, uniqueSchemaName } from "./testDatabase.js";
import type { LlmClient } from "../../src/modules/chat/llm.js";
import { createFakeEmailTransport, type FakeEmailTransport } from "./fakeEmailTransport.js";

export { TEST_DATABASE_URL } from "./testDatabase.js";

export interface TestAppOptions {
  /** Where the admin SPA is served from, overriding the fixture directory. */
  adminStaticDir?: string;
  /** Isolated directory for content image upload tests. */
  contentUploadDir?: string;
  /** Stub model client for chat route tests, so no test ever calls a provider. */
  llm?: LlmClient;
  /**
   * Routes to mount inside the admin portal's protected scope. Exists so a
   * test can prove the `requireAdmin` gate covers whatever is registered
   * there, without waiting for Phase 3's real endpoints.
   */
  adminProtectedRoutes?: (scope: FastifyInstance) => void;
}

export interface TestApp {
  app: FastifyInstance;
  database: DatabaseHandle;
  email: FakeEmailTransport;
  close(): Promise<void>;
}

/**
 * A fully-wired app — real PostgreSQL (its own migrated schema), real
 * validation, real honeypot/rate-limit plugins — with only the email
 * transport swapped for an in-memory fake, so a form route's send() calls are
 * deterministic and inspectable without a real mail server.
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
    DATABASE_URL: TEST_DATABASE_URL,
    GUIDE_EMAIL: "guide@example.at",
    MAIL_FROM: "Norbert Mountain Guide <no-reply@example.at>",
    MEDICAL_ENCRYPTION_KEY: TEST_MEDICAL_ENCRYPTION_KEY,
    ...envOverrides,
  });

  const schemaName = uniqueSchemaName();
  const database = openDatabase(TEST_DATABASE_URL, { schema: schemaName });
  // Created through the same pool, so the `search_path` this handle sets on
  // every connection resolves to it from here on.
  await database.pool.query(`create schema "${schemaName}"`);

  const email = createFakeEmailTransport();
  const app = await buildApp({
    env,
    database,
    migrate: true,
    emailTransport: email,
    ...(options.llm ? { llm: options.llm } : {}),
    ...(options.adminProtectedRoutes
      ? { adminProtectedRoutes: options.adminProtectedRoutes }
      : {}),
    ...(options.adminStaticDir ? { adminStaticDir: options.adminStaticDir } : {}),
    ...(options.contentUploadDir ? { contentUploadDir: options.contentUploadDir } : {}),
  });
  await app.ready();

  return {
    app,
    database,
    email,
    async close() {
      // `app.close()` does not own this handle (it was passed in), so the
      // schema teardown and the pool shutdown are this helper's job.
      await app.close();
      try {
        await database.pool.query(`drop schema if exists "${schemaName}" cascade`);
      } finally {
        await database.close();
      }
    },
  };
}

/* ---------------------------------------------------------------- admin -- */

export const TEST_ADMIN_USERNAME = "admin";
/** Long enough to be realistic; the CLI refuses anything under 16 characters. */
export const TEST_ADMIN_PASSWORD = "a reasonably long test passphrase";
export const TEST_ADMIN_ORIGIN = "http://localhost:4000";

/**
 * Hashing is memory-hard by design and costs real milliseconds, so each test
 * file pays for it once rather than once per `buildTestApp` call.
 */
let cachedAdminHash: string | undefined;
export async function testAdminPasswordHash(): Promise<string> {
  cachedAdminHash ??= await hashAdminPassword(TEST_ADMIN_PASSWORD);
  return cachedAdminHash;
}

/**
 * Stands in for what `npm run build:admin` writes into `backend/public/`.
 * Switching the portal on means serving the SPA, and the SPA's directory has
 * to exist or the app refuses to boot — so every admin test needs this, not
 * only the ones about static files.
 */
export const TEST_ADMIN_STATIC_DIR = "test/fixtures/admin-static";

/** Env overrides that switch the admin portal on with working credentials. */
export async function adminEnv(
  overrides: Record<string, string> = {},
): Promise<Record<string, string>> {
  return {
    ADMIN_ENABLED: "true",
    ADMIN_USERNAME: TEST_ADMIN_USERNAME,
    ADMIN_PASSWORD_HASH: await testAdminPasswordHash(),
    ADMIN_ORIGIN: TEST_ADMIN_ORIGIN,
    ADMIN_STATIC_DIR: TEST_ADMIN_STATIC_DIR,
    ...overrides,
  };
}

/** The headers the portal's own fetch wrapper always sends. */
export const ADMIN_HEADERS = {
  origin: TEST_ADMIN_ORIGIN,
  [ADMIN_REQUEST_HEADER]: "1",
} as const;

/**
 * Signs in and returns the `cookie` header value for subsequent requests.
 * Throws rather than returning something unusable, so a broken login shows up
 * as a failure in the test that caused it.
 */
export async function loginAsAdmin(
  app: FastifyInstance,
  password: string = TEST_ADMIN_PASSWORD,
): Promise<string> {
  const response = await app.inject({
    method: "POST",
    url: "/api/v1/admin/auth/login",
    headers: { ...ADMIN_HEADERS },
    payload: { username: TEST_ADMIN_USERNAME, password },
  });

  if (response.statusCode !== 204) {
    throw new Error(`admin login failed: ${response.statusCode} ${response.body}`);
  }

  const name = adminCookieName(app.env);
  const value = response.cookies.find((c) => c.name === name)?.value;
  if (!value) throw new Error(`admin login set no ${name} cookie`);

  return `${name}=${value}`;
}
