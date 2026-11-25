/*
 * Migration runner.
 *
 * Usable as a library (tests, server boot) and as a CLI via `npm run db:migrate`.
 */
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { migrate } from "drizzle-orm/node-postgres/migrator";

import { openDatabase, type Database_ } from "./client.js";
import { parseEnv } from "../config/env.js";

const here = dirname(fileURLToPath(import.meta.url));

/**
 * The `drizzle/` folder sits at the package root. This file runs from `src/db`
 * in development and `dist/db` after a build, so walk up two levels either way.
 */
export const MIGRATIONS_FOLDER = resolve(here, "../../drizzle");

export interface RunMigrationsOptions {
  migrationsFolder?: string;
  /**
   * Where the applied-migrations bookkeeping table lives. Defaults to
   * Drizzle's own `drizzle` schema.
   *
   * Tests set this to the same throwaway schema their tables are in, so each
   * test's migration state is independent — sharing one bookkeeping table
   * across isolated schemas would make the second test see every migration as
   * already applied and get no tables at all.
   */
  migrationsSchema?: string;
}

export async function runMigrations(
  db: Database_,
  options: RunMigrationsOptions = {},
): Promise<void> {
  await migrate(db, {
    migrationsFolder: options.migrationsFolder ?? MIGRATIONS_FOLDER,
    ...(options.migrationsSchema ? { migrationsSchema: options.migrationsSchema } : {}),
  });
}

async function main(): Promise<void> {
  const env = parseEnv();
  const handle = openDatabase(env.DATABASE_URL);

  try {
    await runMigrations(handle.db);
    console.log(`Migrations applied to ${handle.url}`);
  } finally {
    await handle.close();
  }
}

// Only run when invoked directly, not when imported.
if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  void main();
}
