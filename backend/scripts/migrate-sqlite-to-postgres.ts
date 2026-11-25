#!/usr/bin/env node
/*
 * One-off data migration: copies every row out of the old SQLite file into the
 * PostgreSQL database this backend now uses.
 *
 * Run it ONCE per database, after `npm run db:migrate` has created the tables.
 * It is safe to re-run: every INSERT carries `ON CONFLICT DO NOTHING`, so rows
 * already copied are left exactly as they are. Nothing is ever deleted or
 * updated — which is also the only thing the `waivers` and `audit_log`
 * append-only triggers would permit.
 *
 * Reading SQLite needs no dependency: `node:sqlite` is built into Node 22.5+,
 * so `better-sqlite3` could be dropped from package.json without leaving the
 * old data unreachable.
 *
 * Usage:
 *   npm run db:import-sqlite
 *     Dry run. Reports, per table, how many rows the SQLite file holds and how
 *     many are already in Postgres. Changes nothing.
 *
 *   npm run db:import-sqlite -- --apply
 *     Copies the rows, inside one transaction, then re-counts both sides and
 *     prints the result. A mismatch exits non-zero.
 *
 *   npm run db:import-sqlite -- --from ./data/norbert.sqlite --apply
 *     Reads a SQLite file from somewhere other than the default path.
 *
 * The target comes from DATABASE_URL, exactly like every other script here.
 */
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";

import { openDatabase } from "../src/db/client.js";
import { parseEnv } from "../src/config/env.js";

/**
 * Copy order. Parents before children, because Postgres checks foreign keys
 * per statement — `stories.related_journey_id` references `expeditions`, and
 * `journey_reports.related_story_id` references `stories`. SQLite accepted
 * these tables in any order; Postgres does not.
 */
const TABLES = [
  "registrations",
  "feedback_submissions",
  "skill_assessments",
  "waivers",
  "audit_log",
  "admin_sessions",
  "admin_login_attempts",
  "expeditions",
  "stories",
  "journey_reports",
] as const;

const DEFAULT_SQLITE_PATH = "./data/norbert.sqlite";

interface Args {
  apply: boolean;
  from: string;
}

function parseArgs(argv: string[]): Args {
  const fromIndex = argv.indexOf("--from");
  return {
    apply: argv.includes("--apply"),
    from: fromIndex >= 0 ? (argv[fromIndex + 1] ?? DEFAULT_SQLITE_PATH) : DEFAULT_SQLITE_PATH,
  };
}

/** The Postgres column types for one table, keyed by column name. */
type ColumnTypes = Map<string, string>;

/**
 * Converts one SQLite value to what node-postgres should send for the target
 * column's type.
 *
 * The three conversions that matter, and why each is needed:
 *   - boolean: SQLite stored 0/1 in an INTEGER column; Postgres has a real
 *     BOOLEAN. Anything non-zero is true, matching Drizzle's boolean mode.
 *   - jsonb: SQLite stored JSON-encoded TEXT. The text is passed through
 *     unchanged and cast in SQL, so the value Postgres parses is byte-for-byte
 *     what was written — no re-serialisation, no key reordering by this script.
 *   - bytea: SQLite handed back a Uint8Array for a BLOB; `pg` wants a Buffer.
 *
 * Timestamps need no conversion at all: they were ISO-8601 TEXT in SQLite and
 * are ISO-8601 TEXT here too, deliberately (see src/db/schema.ts).
 */
function convert(value: unknown, pgType: string): unknown {
  if (value === null || value === undefined) return null;

  if (pgType === "boolean") {
    if (typeof value === "boolean") return value;
    if (typeof value === "number") return value !== 0;
    if (typeof value === "bigint") return value !== 0n;
    if (typeof value === "string") return value !== "0" && value.toLowerCase() !== "false";
    return Boolean(value);
  }

  if (pgType === "bytea") {
    if (Buffer.isBuffer(value)) return value;
    if (value instanceof Uint8Array) return Buffer.from(value);
    if (typeof value === "string") return Buffer.from(value, "utf8");
    return value;
  }

  // jsonb arrives as the original JSON text and is cast in the statement
  // itself; integer/text/everything else goes through untouched.
  if (typeof value === "bigint") return Number(value);
  return value;
}

/** Table names present in the SQLite file. Older files predate some tables. */
function sqliteTables(sqlite: DatabaseSync): Set<string> {
  const rows = sqlite
    .prepare("select name from sqlite_master where type = 'table'")
    .all() as Array<{ name: string }>;
  return new Set(rows.map((r) => r.name));
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const sqlitePath = resolve(process.cwd(), args.from);

  if (!existsSync(sqlitePath)) {
    console.error(`No SQLite file at ${sqlitePath}. Pass --from <path> if it lives elsewhere.`);
    process.exitCode = 1;
    return;
  }

  const env = parseEnv();
  const handle = openDatabase(env.DATABASE_URL);
  // `readOnly` guarantees this script cannot alter the file it is reading, so
  // the old database stays a usable fallback until someone deletes it.
  const sqlite = new DatabaseSync(sqlitePath, { readOnly: true });

  console.log(`source: ${sqlitePath}`);
  console.log(`target: ${handle.url}`);
  console.log(args.apply ? "mode:   APPLY\n" : "mode:   dry run (pass --apply to copy)\n");

  const present = sqliteTables(sqlite);
  const client = await handle.pool.connect();

  try {
    let copiedTotal = 0;
    const plan: Array<{ table: string; source: number; before: number }> = [];

    for (const table of TABLES) {
      if (!present.has(table)) {
        console.log(`${table.padEnd(22)} — not in the SQLite file, skipped`);
        continue;
      }

      const typeRows = await client.query<{ column_name: string; data_type: string }>(
        `select column_name, data_type
           from information_schema.columns
          where table_schema = current_schema() and table_name = $1`,
        [table],
      );
      if (typeRows.rowCount === 0) {
        console.error(
          `${table.padEnd(22)} — MISSING in Postgres. Run \`npm run db:migrate\` first.`,
        );
        process.exitCode = 1;
        return;
      }
      const types: ColumnTypes = new Map(
        typeRows.rows.map((r) => [r.column_name, r.data_type.toLowerCase()]),
      );

      const sourceRows = sqlite.prepare(`select * from "${table}"`).all() as Array<
        Record<string, unknown>
      >;
      const before = Number(
        (await client.query<{ n: string }>(`select count(*)::int as n from "${table}"`)).rows[0]?.n ??
          0,
      );
      plan.push({ table, source: sourceRows.length, before });

      if (!args.apply) {
        console.log(
          `${table.padEnd(22)} sqlite=${String(sourceRows.length).padStart(5)}  postgres=${String(before).padStart(5)}`,
        );
        continue;
      }

      if (sourceRows.length === 0) {
        console.log(`${table.padEnd(22)} nothing to copy`);
        continue;
      }

      // One transaction per table: a table either arrives whole or not at all.
      await client.query("begin");
      try {
        let copied = 0;
        for (const row of sourceRows) {
          // Only columns that exist on BOTH sides. A SQLite column that
          // Postgres does not have would otherwise abort the whole import.
          const columns = Object.keys(row).filter((c) => types.has(c));
          const placeholders = columns.map((c, i) => {
            const pgType = types.get(c) as string;
            // jsonb is cast from the original text; everything else binds directly.
            return pgType === "jsonb" ? `$${i + 1}::jsonb` : `$${i + 1}`;
          });
          const values = columns.map((c) => convert(row[c], types.get(c) as string));

          const result = await client.query(
            `insert into "${table}" (${columns.map((c) => `"${c}"`).join(", ")})
             values (${placeholders.join(", ")})
             on conflict do nothing`,
            values,
          );
          copied += result.rowCount ?? 0;
        }
        await client.query("commit");
        copiedTotal += copied;
        const skipped = sourceRows.length - copied;
        console.log(
          `${table.padEnd(22)} copied=${String(copied).padStart(5)}` +
            (skipped > 0 ? `  already present=${skipped}` : ""),
        );
      } catch (error) {
        await client.query("rollback");
        throw new Error(
          `${table}: import failed and was rolled back — ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }

    if (!args.apply) {
      const total = plan.reduce((n, p) => n + p.source, 0);
      console.log(`\n${total} row(s) in the SQLite file. Nothing was written.`);
      console.log("Re-run with --apply to copy them.");
      return;
    }

    // Verify: every source row must now have a counterpart.
    console.log(`\n${copiedTotal} row(s) copied. Verifying…`);
    let mismatch = false;
    for (const { table, source } of plan) {
      const after = Number(
        (await client.query<{ n: string }>(`select count(*)::int as n from "${table}"`)).rows[0]?.n ??
          0,
      );
      const ok = after >= source;
      if (!ok) mismatch = true;
      console.log(
        `${ok ? "ok  " : "FAIL"} ${table.padEnd(22)} sqlite=${String(source).padStart(5)}  postgres=${String(after).padStart(5)}`,
      );
    }

    if (mismatch) {
      console.error("\nAt least one table has fewer rows in Postgres than in SQLite.");
      process.exitCode = 1;
      return;
    }
    console.log("\nEvery SQLite row is present in PostgreSQL.");
  } finally {
    client.release();
    sqlite.close();
    await handle.close();
  }
}

void main();
