#!/usr/bin/env node
/*
 * Refuses an export that still contains the admin interface.
 *
 * `next build` writes the whole app into `out/`, admin pages included,
 * because they are part of the same Next project. That is fine — the backend
 * takes its copy from there. It stops being fine the moment `out/` is
 * uploaded to the public static host as it stands: the login form would then
 * be served from an origin that has no session cookie, no CSP from the
 * backend, and no `X-Robots-Tag`.
 *
 * Nothing about the interface is secret — it is a login form, and the API it
 * talks to is gated server-side — so this is not the last line of defence.
 * It is the one that stops a confusing second copy of the portal appearing
 * at an address nobody intended to publish.
 *
 * Run it against whatever directory is about to be uploaded:
 *
 *   node scripts/check-public-export.mjs            # checks ./out
 *   node scripts/check-public-export.mjs dist/site
 */
import { readdir } from "node:fs/promises";
import { resolve } from "node:path";

const target = resolve(process.argv[2] ?? "out");

/** Anything whose name starts with `admin`: `admin.html`, `admin.txt`, `admin/`. */
const ADMIN_PREFIX = "admin";

async function main() {
  let entries;
  try {
    entries = await readdir(target);
  } catch {
    console.error(`Nothing to check: ${target} does not exist.`);
    process.exit(1);
  }

  const found = entries.filter((name) => name.toLowerCase().startsWith(ADMIN_PREFIX));

  if (found.length === 0) {
    console.log(`${target} carries no admin files. Safe to upload.`);
    return;
  }

  console.error(
    `${target} still contains the admin interface:\n` +
      found.map((name) => `  - ${name}`).join("\n") +
      "\n\nThe portal is served by the backend from backend/public/ (see\n" +
      "`npm run build:admin`), not by the public static host. Exclude these\n" +
      "from the upload, or copy the public files to a separate directory and\n" +
      "point this check at that.",
  );
  process.exit(1);
}

main();
