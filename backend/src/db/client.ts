/*
 * SQLite connection management.
 *
 * DATABASE_URL is a `file:` URL (or `:memory:` for tests). The data directory
 * is created on demand so a fresh checkout boots without manual setup.
 */
import { mkdirSync } from "node:fs";
import { dirname, isAbsolute, resolve } from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { sql } from "drizzle-orm";

import * as schema from "./schema.js";

export type Database_ = ReturnType<typeof drizzle<typeof schema>>;

export interface DatabaseHandle {
  db: Database_;
  sqlite: Database.Database;
  /** Absolute path, or ":memory:". */
  path: string;
  close: () => void;
}

const MEMORY = ":memory:";

/**
 * Turns a DATABASE_URL into a filesystem path.
 *
 * Accepts `file:./data/x.sqlite`, `file::memory:`, `:memory:`, and a bare
 * relative or absolute path. Relative paths resolve against the process cwd,
 * which is the backend package root in every npm script.
 */
export function resolveDatabasePath(databaseUrl: string): string {
  let raw = databaseUrl.trim();

  if (raw.startsWith("file:")) {
    raw = raw.slice("file:".length);
  }
  // `file://./data/x` and `file:///abs/path` both show up in the wild.
  raw = raw.replace(/^\/\/(?=\.|\/)/, "");

  if (raw === MEMORY || raw === "" || raw.startsWith(MEMORY)) {
    return MEMORY;
  }

  return isAbsolute(raw) ? raw : resolve(process.cwd(), raw);
}

/**
 * Opens the database, creating the parent directory if needed.
 *
 * `recursive: true` makes mkdir a no-op when the directory already exists, so
 * this is safe to call on every boot and from concurrent processes.
 */
export function openDatabase(databaseUrl: string): DatabaseHandle {
  const path = resolveDatabasePath(databaseUrl);

  if (path !== MEMORY) {
    mkdirSync(dirname(path), { recursive: true });
  }

  const sqlite = new Database(path);

  // Enforce declared foreign keys — SQLite ignores them unless asked.
  sqlite.pragma("foreign_keys = ON");
  // WAL lets reads proceed during a write. Meaningless for :memory:.
  if (path !== MEMORY) {
    sqlite.pragma("journal_mode = WAL");
  }
  // Wait rather than failing instantly when another process holds the lock.
  sqlite.pragma("busy_timeout = 5000");
  sqlite.pragma("synchronous = NORMAL");

  const db = drizzle(sqlite, { schema, casing: "snake_case" });

  return {
    db,
    sqlite,
    path,
    close: () => {
      if (sqlite.open) sqlite.close();
    },
  };
}

/**
 * Readiness probe used by /readyz. Throws if the database is unusable.
 *
 * This counts rows in a real table rather than running `select 1`, because an
 * open-but-unmigrated database answers `select 1` happily — which is exactly
 * the failure mode worth catching in production, where migrations do not run
 * automatically at boot.
 */
export function checkDatabase(db: Database_): void {
  db.select({ n: sql<number>`count(*)` }).from(schema.registrations).get();
}

export { schema };
