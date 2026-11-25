#!/usr/bin/env node
/*
 * Operator CLI: decrypts and prints a waiver's medical notes, and writes an
 * audit_log entry for the read. This is the ONLY place in the codebase that
 * decrypts medical data for a human to read — nothing in the HTTP request
 * path (any *.routes.ts) may do this; see waiver.service.ts's
 * `decryptWaiverMedical` docblock.
 *
 * Usage:
 *   npx tsx src/scripts/read-waiver-medical.ts <waiverId> --actor "Jane Doe" --reason "insurance claim #123"
 */
import { eq } from "drizzle-orm";

import { parseEnv } from "../config/env.js";
import { openDatabase } from "../db/client.js";
import { waivers } from "../db/schema.js";
import { recordAuditLogEntry } from "../lib/auditLog.js";
import { decryptWaiverMedical } from "../modules/waiver/waiver.service.js";
import { CliUsageError, parseWaiverCliArgs } from "./cliArgs.js";

const USAGE =
  'Usage: npx tsx src/scripts/read-waiver-medical.ts <waiverId> --actor "Your Name" --reason "why"';

async function main(): Promise<void> {
  const args = parseWaiverCliArgs(process.argv.slice(2), USAGE);

  const env = parseEnv();
  const handle = openDatabase(env.DATABASE_URL);

  try {
    const [row] = await handle.db
      .select()
      .from(waivers)
      .where(eq(waivers.id, args.waiverId))
      .limit(1);
    if (!row) {
      console.error(`No waiver found with id ${args.waiverId}.`);
      process.exitCode = 1;
      return;
    }

    if (!row.medicalPresent) {
      console.log(`Waiver ${args.waiverId} (${row.participantName}): no medical information on file.`);
      // Nothing was decrypted, so no audit entry — there is nothing to audit.
      return;
    }

    const plaintext = decryptWaiverMedical(row, env);

    // Written BEFORE printing: if the audit write itself failed, the operator
    // should see that failure instead of a false sense that this read was logged.
    await recordAuditLogEntry(handle.db, {
      tableName: "waivers",
      recordId: row.id,
      action: "decrypt_medical",
      actor: args.actor,
      reason: args.reason,
    });

    console.log(`Waiver ${args.waiverId} (${row.participantName}) — medical information:\n`);
    console.log(plaintext);
    console.log(`\n(This read was recorded in audit_log as actor="${args.actor}".)`);
  } finally {
    await handle.close();
  }
}

try {
  await main();
} catch (error) {
  if (error instanceof CliUsageError) {
    console.error(error.message);
    process.exitCode = 1;
  } else {
    throw error;
  }
}
