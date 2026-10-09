/*
 * Migration runner.
 *
 * Usable as a library (tests, server boot) and as a CLI via `npm run db:migrate`.
 */
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";

import { openDatabase, type Database_ } from "./client.js";
import { parseEnv } from "../config/env.js";

const here = dirname(fileURLToPath(import.meta.url));

/**
 * The `drizzle/` folder sits at the package root. This file runs from `src/db`
 * in development and `dist/db` after a build, so walk up two levels either way.
 */
export const MIGRATIONS_FOLDER = resolve(here, "../../drizzle");

export function runMigrations(db: Database_, migrationsFolder = MIGRATIONS_FOLDER): void {
  migrate(db, { migrationsFolder });
}

function main(): void {
  const env = parseEnv();
  const handle = openDatabase(env.DATABASE_URL);

  try {
    runMigrations(handle.db);
    console.log(`Migrations applied to ${handle.path}`);
  } finally {
    handle.close();
  }
}

// Only run when invoked directly, not when imported.
if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  main();
}
