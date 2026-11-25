/*
 * Where the tests' PostgreSQL lives, and how each test gets its own copy of
 * the schema.
 *
 * Postgres has no `:memory:`, so the per-test isolation the SQLite suite got
 * for free has to be built: every test (or test app) creates its own Postgres
 * SCHEMA inside one database, migrates into it, and drops it afterwards.
 * Nothing is shared between tests but the server itself.
 *
 * Deliberately free of any import from `src/app.ts` and of `vitest` itself,
 * so a test that only needs a database does not pull the whole Fastify
 * application graph into the module registry to get one connection string.
 */
import { randomUUID } from "node:crypto";

import { openDatabase, type DatabaseHandle } from "../../src/db/client.js";
import { runMigrations } from "../../src/db/migrate.js";

export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  process.env.DATABASE_URL ??
  "postgres://postgres:postgres@localhost:5432/norbert_test";

/** A fresh, collision-proof schema name. Lowercase: Postgres folds unquoted identifiers. */
export function uniqueSchemaName(): string {
  return `test_${randomUUID().replace(/-/g, "")}`;
}

/**
 * A `DatabaseHandle` on its own throwaway schema, whose `close()` also drops
 * that schema.
 *
 * The drop-in replacement for the `openDatabase(":memory:")` the SQLite suite
 * used in tests that hand the handle to `buildApp({ migrate: true })` and let
 * the app run the migrations into it.
 */
export async function openTestDatabase(): Promise<DatabaseHandle> {
  const schemaName = uniqueSchemaName();
  const handle = openDatabase(TEST_DATABASE_URL, { schema: schemaName });
  await handle.pool.query(`create schema "${schemaName}"`);

  const closePool = handle.close;
  return {
    ...handle,
    close: async () => {
      try {
        await handle.pool.query(`drop schema if exists "${schemaName}" cascade`);
      } finally {
        await closePool();
      }
    },
  };
}

export interface TestDatabase {
  handle: DatabaseHandle;
  schemaName: string;
  /** Drops the schema and closes the pool. Safe to call once. */
  close(): Promise<void>;
}

/**
 * An isolated, fully migrated database schema.
 *
 * The migration bookkeeping goes into the same throwaway schema as the tables
 * — sharing Drizzle's default `drizzle` schema across isolated test schemas
 * would make the second caller see every migration as already applied and get
 * no tables at all.
 */
export async function createTestDatabase(): Promise<TestDatabase> {
  const schemaName = uniqueSchemaName();
  const handle = openDatabase(TEST_DATABASE_URL, { schema: schemaName });

  // Created through the same pool, so the `search_path` this handle sets on
  // every new connection resolves to it from here on.
  await handle.pool.query(`create schema "${schemaName}"`);
  await runMigrations(handle.db, { migrationsSchema: schemaName });

  return {
    handle,
    schemaName,
    async close() {
      try {
        await handle.pool.query(`drop schema if exists "${schemaName}" cascade`);
      } finally {
        await handle.close();
      }
    },
  };
}
