#!/usr/bin/env node
/*
 * Removes the admin interface from `out/` before the export is published to
 * the public static host.
 *
 * `next build` writes the whole app into `out/`, admin pages included,
 * because they are part of the same Next project. The backend takes its own
 * copy from there (see copy-admin.mjs) and serves it with a session cookie, a
 * Content-Security-Policy and an `X-Robots-Tag`. The static host can offer
 * none of those, so the copy it would publish is a login form that can never
 * log anyone in — against an origin with no API behind it.
 *
 * That is not a leak. The bundle holds no secrets and the real API is gated
 * server-side. It is a second, confusing portal at an address nobody meant to
 * publish, and it shadows the redirect that is supposed to send visitors to
 * the backend instead.
 *
 * Dependency-free and platform-agnostic for the same reason copy-admin.mjs
 * is: development happens on Windows and the deploy runs on Linux, so neither
 * `rm -rf` nor `rmdir /s` is available in both. Paths resolve from this
 * file's own location rather than `process.cwd()`, so it does not matter
 * which directory invokes it.
 *
 * Run it against whatever directory is about to be uploaded:
 *
 *   node scripts/strip-admin-export.mjs            # strips ./out
 *   node scripts/strip-admin-export.mjs dist/site
 *
 * `npm run check:public-export` then proves the removal worked. The two are
 * meant to run as a pair, and `npm run build:public` does exactly that.
 */
import { rm, stat } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/*
 * The mirror image of copy-admin.mjs's list, minus `_next` and `404.html`.
 *
 * `_next/` stays: its chunks are shared with the public pages, so removing it
 * would take the whole site down. Some of those chunks do contain admin code,
 * which is unavoidable and inert — nothing in the published export references
 * them once the HTML below is gone.
 *
 * `404.html` stays too; it is the public site's error page as much as the
 * portal's.
 */
const ENTRIES = ["admin.html", "admin.txt", "admin"];

async function exists(path) {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const target = resolve(REPO_ROOT, process.argv[2] ?? "out");

  if (!(await exists(target))) {
    throw new Error(`Nothing to strip: ${target} does not exist. Run \`npm run build\` first.`);
  }

  const removed = [];
  for (const entry of ENTRIES) {
    const path = join(target, entry);
    // A missing entry is not a failure: this has to be safe to run twice, and
    // safe to run against an export that never had an admin route.
    if (!(await exists(path))) continue;
    await rm(path, { recursive: true, force: true });
    removed.push(entry);
  }

  console.log(
    removed.length === 0
      ? `${target} carried no admin files; nothing to strip.`
      : `Stripped ${removed.join(", ")} from ${target}`,
  );
}

main().catch((error) => {
  console.error(error.message ?? error);
  process.exit(1);
});
