#!/usr/bin/env node
/*
 * Operator CLI: turns a password into the `ADMIN_PASSWORD_HASH` value.
 *
 * The password is read from STDIN, never from argv. A password passed as an
 * argument lands in shell history, in `ps` output, and in any process-listing
 * a co-tenant can read — all three outlive the terminal session.
 *
 * Usage:
 *   npm run admin:hash-password            # prompts, input hidden on a TTY
 *   echo "correct horse battery" | npm run admin:hash-password
 *
 * Nothing is written anywhere: the hash is printed, and the operator pastes
 * it into .env or the hosting dashboard themselves.
 */
// The promises variant, so `question()` returns a promise rather than
// taking a callback.
import { createInterface } from "node:readline/promises";

import { hashAdminPassword, parseAdminPasswordHash } from "../lib/adminPassword.js";

/** Below this, the single-account model has nothing else protecting it. */
const MIN_PASSWORD_LENGTH = 16;

/**
 * Reads one line from stdin.
 *
 * On a TTY the echo is suppressed by muting the output stream, so the
 * password never appears on screen or in a scrollback buffer. When stdin is a
 * pipe there is nothing to mute and the line is simply read.
 */
async function readPassword(prompt: string): Promise<string> {
  const isTty = process.stdin.isTTY === true;
  const output = process.stderr;
  let muted = false;

  const rl = createInterface({
    input: process.stdin,
    output,
    terminal: isTty,
  });

  if (isTty) {
    // `_writeToOutput` is readline's own hook for exactly this; there is no
    // public API for a hidden prompt in Node.
    (rl as unknown as { _writeToOutput: (chunk: string) => void })._writeToOutput = (chunk) => {
      if (!muted) output.write(chunk);
    };
  }

  try {
    const answer = rl.question(isTty ? prompt : "");
    muted = true;
    const value = await answer;
    if (isTty) output.write("\n");
    return value;
  } finally {
    muted = false;
    rl.close();
  }
}

async function main(): Promise<void> {
  const password = (await readPassword("Admin password: ")).trim();

  if (password.length < MIN_PASSWORD_LENGTH) {
    console.error(
      `Password must be at least ${MIN_PASSWORD_LENGTH} characters. ` +
        "This is the only credential protecting every submission, every signed " +
        "waiver and the audit log, so length is the defence that matters.",
    );
    process.exitCode = 1;
    return;
  }

  const hash = await hashAdminPassword(password);
  // Proves the value this script just printed will parse at boot, rather than
  // discovering a format mistake on the operator's first login.
  parseAdminPasswordHash(hash);

  console.error("\nAdd this to .env (or your hosting dashboard):\n");
  // The hash itself goes to stdout, so `... | tail -1` and redirection work.
  console.log(`ADMIN_PASSWORD_HASH=${hash}`);
  console.error(
    "\nRotating this value immediately invalidates every signed-in session.\n" +
      "Keep the password itself out of shell history.",
  );
}

await main();
