/*
 * PostgreSQL connection management.
 *
 * DATABASE_URL is a libpq connection URL — `postgres://user:pass@host:port/db`
 * (`postgresql://` is accepted as the same thing). Unlike the SQLite file this
 * replaced there is nothing to create on disk, so a fresh checkout needs the
 * database to exist first; `npm run db:migrate` then fills it in.
 *
 * Every query in this codebase is asynchronous, because the driver is. There
 * is no synchronous Postgres client the way `better-sqlite3` was a synchronous
 * SQLite one, so `.get()`/`.all()`/`.run()` are gone throughout and the
 * equivalent awaited Drizzle calls take their place.
 */
import { Pool, type PoolConfig } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { sql } from "drizzle-orm";

import * as schema from "./schema.js";

export type Database_ = ReturnType<typeof drizzle<typeof schema>>;

export interface DatabaseHandle {
  db: Database_;
  /** The underlying connection pool, for raw SQL and for tests. */
  pool: Pool;
  /** The connection URL this handle was opened with, password redacted. */
  url: string;
  /**
   * The Postgres schema every connection's `search_path` points at, when one
   * was requested. Undefined means the server's default (`public`).
   */
  schema?: string;
  close: () => Promise<void>;
}

export interface OpenDatabaseOptions {
  /**
   * Put every connection's `search_path` on this Postgres schema instead of
   * `public`. Tests use it to give each app its own isolated set of tables
   * inside one database — the closest equivalent to the `:memory:` SQLite
   * database each test used to get, which Postgres has no counterpart for.
   */
  schema?: string;
  /** Maximum pooled connections. Small by default; this is a single-guide site. */
  max?: number;
}

const DEFAULT_POOL_MAX = 10;

/**
 * Validates a Postgres connection URL and returns it unchanged.
 *
 * Kept as a named export because `DATABASE_URL` is the one piece of
 * configuration that can fail in a way worth a clear message: a leftover
 * `file:./data/norbert.sqlite` from before this migration is a configuration
 * error, not a connection error, and saying so beats a driver-level ENOTFOUND
 * three layers down.
 */
export function resolveDatabaseUrl(databaseUrl: string): string {
  const raw = databaseUrl.trim();

  if (raw === "") {
    throw new Error("DATABASE_URL is empty; expected a postgres:// connection URL.");
  }

  if (raw.startsWith("file:") || raw === ":memory:" || /\.sqlite\b/.test(raw)) {
    throw new Error(
      `DATABASE_URL looks like a SQLite path ("${raw}"). This backend uses PostgreSQL — ` +
        "expected something like postgres://user:password@localhost:5432/norbert.",
    );
  }

  if (!/^postgres(ql)?:\/\//.test(raw)) {
    throw new Error(
      `DATABASE_URL must be a postgres:// or postgresql:// URL (got "${redactUrl(raw)}").`,
    );
  }

  return raw;
}

/** The URL with any password replaced, so it is safe to log or report. */
export function redactUrl(databaseUrl: string): string {
  return databaseUrl.replace(/(postgres(?:ql)?:\/\/[^:/?#]+:)[^@]*@/i, "$1***@");
}

/**
 * Opens a connection pool.
 *
 * Synchronous, like the SQLite version it replaces: `pg.Pool` connects lazily,
 * so nothing here touches the network and a caller still gets a handle it can
 * hold. The first query is where an unreachable server shows up.
 */
export function openDatabase(databaseUrl: string, options: OpenDatabaseOptions = {}): DatabaseHandle {
  const url = resolveDatabaseUrl(databaseUrl);

  const config: PoolConfig = {
    connectionString: url,
    max: options.max ?? DEFAULT_POOL_MAX,
  };

  if (options.schema) {
    /*
     * Sent as a libpq startup parameter rather than as a `SET search_path`
     * query on each new connection: the server applies it before the
     * connection is handed out, so there is no window in which a query could
     * run against the wrong schema and no extra round trip.
     *
     * It does not require the schema to exist yet, so a caller may create it
     * through this same pool afterwards.
     */
    if (!/^[A-Za-z_][A-Za-z0-9_$]*$/.test(options.schema)) {
      throw new Error(
        `Invalid Postgres schema name "${options.schema}": expected an unquoted identifier.`,
      );
    }
    config.options = `-c search_path=${options.schema},public`;
  }

  const pool = new Pool(config);

  /*
   * Without this the process dies on a connection that drops while idle in
   * the pool — pg emits the error on the pool, and an unhandled 'error' event
   * is fatal. The pool discards the broken client either way; this just keeps
   * the failure to a log line.
   */
  pool.on("error", () => {
    /* a broken idle connection is removed from the pool; nothing to do */
  });

  const db = drizzle(pool, { schema, casing: "snake_case" });

  return {
    db,
    pool,
    url: redactUrl(url),
    ...(options.schema ? { schema: options.schema } : {}),
    close: async () => {
      await pool.end();
    },
  };
}

/**
 * The single row a one-row `INSERT ... RETURNING` is guaranteed to produce.
 *
 * Under SQLite these call sites read `.returning().get()`, which Drizzle typed
 * as a plain row. The Postgres query builder resolves to an array instead, and
 * `noUncheckedIndexedAccess` then types `rows[0]` as possibly undefined — so
 * the invariant is stated once here rather than re-asserted at every caller.
 */
export function insertedRow<T>(rows: T[]): T {
  const [row] = rows;
  if (!row) {
    throw new Error("expected one row from a RETURNING clause, but none came back");
  }
  return row;
}

/**
 * Readiness probe used by /readyz. Throws if the database is unusable.
 *
 * This counts rows in a real table rather than running `select 1`, because a
 * reachable-but-unmigrated database answers `select 1` happily — which is
 * exactly the failure mode worth catching in production, where migrations do
 * not run automatically at boot.
 */
export async function checkDatabase(db: Database_): Promise<void> {
  await db.select({ n: sql<number>`count(*)::int` }).from(schema.registrations);
}

export { schema };
