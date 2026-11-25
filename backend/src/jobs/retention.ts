#!/usr/bin/env node
/*
 * Waiver retention job.
 *
 * Finds waivers whose `retentionUntil` date has passed and which still carry
 * medical data (`medicalPresent = true`, `erasedAt IS NULL`), and — only with
 * `--apply` — crypto-shreds just the medical_* columns on each one, via the
 * exact same mechanism as the manual `erase-waiver-medical` CLI
 * (`eraseWaiverMedical` in `waiver.service.ts`). It NEVER deletes a row and
 * NEVER touches any legally material column (name, signature, acknowledgement
 * text, record hash, PDF, timestamps) — the append-only trigger in
 * `drizzle/0001_waiver_append_only.sql` would reject that regardless.
 *
 * THIS IS A POLICY DECISION PENDING LEGAL REVIEW, not just an engineering
 * detail: automatically erasing medical data once `retentionUntil` passes,
 * rather than only on an explicit data-subject request, is one reading of
 * "retention period" among several a reviewer might prefer (see the README's
 * "Waiver compliance notes"). Until that's confirmed, this job:
 *   - defaults to a dry run that only reports candidates and changes nothing;
 *   - requires an explicit `--apply` flag, plus the same `--actor`/`--reason`
 *     every other privileged waiver operation requires, to take any action;
 *   - is not wired into any scheduler by this codebase — an operator (or a
 *     cron/scheduled-task entry someone deliberately sets up) decides when it
 *     runs, exactly like the other two operator CLIs.
 *
 * Usage:
 *   npx tsx src/jobs/retention.ts
 *     Dry run: lists every waiver past its retention window that still has
 *     medical data on file. Changes nothing.
 *
 *   npx tsx src/jobs/retention.ts --apply --actor "Jane Doe" --reason "scheduled annual retention pass"
 *     Erases (crypto-shreds) the medical data on every listed candidate and
 *     writes one audit_log entry per row.
 */
import { and, eq, isNull, lte } from "drizzle-orm";

import { parseEnv } from "../config/env.js";
import { openDatabase, type Database_ } from "../db/client.js";
import { waivers } from "../db/schema.js";
import { eraseWaiverMedical } from "../modules/waiver/waiver.service.js";

export interface RetentionCandidate {
  id: string;
  participantName: string;
  retentionUntil: string;
}

/** Today's date (UTC) as YYYY-MM-DD, matching how `retentionUntil` is stored. */
export function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Waivers whose medical data is past its retention window and not already
 * erased. `asOfDate` is injectable for tests; production always passes
 * today's date.
 */
export async function findRetentionCandidates(
  db: Database_,
  asOfDate: string,
): Promise<RetentionCandidate[]> {
  return db
    .select({
      id: waivers.id,
      participantName: waivers.participantName,
      retentionUntil: waivers.retentionUntil,
    })
    .from(waivers)
    .where(
      and(eq(waivers.medicalPresent, true), isNull(waivers.erasedAt), lte(waivers.retentionUntil, asOfDate)),
    );
}

/** Erases every candidate's medical data, returning how many rows were actually changed. */
export async function applyRetentionErasure(
  db: Database_,
  candidates: RetentionCandidate[],
  actor: string,
  reason: string,
): Promise<number> {
  let erased = 0;
  for (const candidate of candidates) {
    const result = await eraseWaiverMedical(db, candidate.id, actor, reason);
    if (result.status === "erased") erased += 1;
  }
  return erased;
}

interface RetentionCliArgs {
  apply: boolean;
  actor?: string;
  reason?: string;
}

function parseArgs(argv: string[]): RetentionCliArgs {
  const apply = argv.includes("--apply");
  const actorIndex = argv.indexOf("--actor");
  const reasonIndex = argv.indexOf("--reason");
  return {
    apply,
    actor: actorIndex >= 0 ? argv[actorIndex + 1] : undefined,
    reason: reasonIndex >= 0 ? argv[reasonIndex + 1] : undefined,
  };
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const env = parseEnv();
  const handle = openDatabase(env.DATABASE_URL);

  try {
    const candidates = await findRetentionCandidates(handle.db, todayIsoDate());

    if (candidates.length === 0) {
      console.log("No waivers are past their medical-data retention window.");
      return;
    }

    console.log(`${candidates.length} waiver(s) past retention and still carrying medical data:`);
    for (const candidate of candidates) {
      console.log(`  - ${candidate.id} (${candidate.participantName}), retentionUntil=${candidate.retentionUntil}`);
    }

    if (!args.apply) {
      console.log(
        '\nDry run only — nothing was changed. Re-run with --apply --actor "Your Name" --reason "why" to erase.',
      );
      return;
    }

    if (!args.actor || !args.reason) {
      console.error("--apply requires both --actor (who authorized this run) and --reason.");
      process.exitCode = 1;
      return;
    }

    const erased = await applyRetentionErasure(handle.db, candidates, args.actor, args.reason);
    console.log(`\nErased medical data on ${erased} of ${candidates.length} candidate(s).`);
  } finally {
    await handle.close();
  }
}

// Only run when executed directly (`tsx src/jobs/retention.ts` in
// development, `node dist/jobs/retention.js` in production), not when
// imported for its exported functions by tests.
if (process.argv[1] && /retention\.(ts|js)$/.test(process.argv[1])) {
  void main();
}
