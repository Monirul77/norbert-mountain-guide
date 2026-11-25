#!/usr/bin/env node
/*
 * Operator CLI: cryptographically erases a waiver's medical notes (e.g. for
 * a GDPR Article 17 erasure request) and writes an audit_log entry for it.
 *
 * This nulls the ciphertext/iv/tag/keyId columns and flips `medicalPresent`
 * to false — "crypto-shredding" rather than overwriting the plaintext
 * (there never is a decrypted copy sitting in the database to overwrite).
 * Every other column on the row is untouched: the legally material fields
 * (who signed what, when, acknowledging what) are NOT erased by this tool,
 * and the append-only trigger in drizzle/0001_waiver_append_only.sql would
 * reject any attempt to change them here regardless.
 *
 * Usage:
 *   npx tsx src/scripts/erase-waiver-medical.ts <waiverId> --actor "Jane Doe" --reason "GDPR erasure request #45"
 */
import { parseEnv } from "../config/env.js";
import { openDatabase } from "../db/client.js";
import { eraseWaiverMedical } from "../modules/waiver/waiver.service.js";
import { CliUsageError, parseWaiverCliArgs } from "./cliArgs.js";

const USAGE =
  'Usage: npx tsx src/scripts/erase-waiver-medical.ts <waiverId> --actor "Your Name" --reason "why"';

async function main(): Promise<void> {
  const args = parseWaiverCliArgs(process.argv.slice(2), USAGE);

  const env = parseEnv();
  const handle = openDatabase(env.DATABASE_URL);

  try {
    const result = await eraseWaiverMedical(handle.db, args.waiverId, args.actor, args.reason);

    switch (result.status) {
      case "not_found":
        console.error(`No waiver found with id ${args.waiverId}.`);
        process.exitCode = 1;
        return;
      case "already_clean":
        console.log(`Waiver ${args.waiverId} (${result.participantName}) has no medical information to erase.`);
        return;
      case "erased":
        console.log(
          `Erased medical information for waiver ${args.waiverId} (${result.participantName}). ` +
            `All other fields on the record are unchanged and remain immutable.`,
        );
        return;
    }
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
