#!/usr/bin/env node
/*
 * Copies the exported admin interface from `out/` into `backend/public/`,
 * which is where ADMIN_STATIC_DIR points and what
 * backend/src/modules/admin/admin.static.ts serves.
 *
 * Dependency-free and platform-agnostic on purpose: development happens on
 * Windows and the deploy runs on Linux, so neither `cp -r` nor `robocopy` is
 * available in both. Node's own `fs.cp` is.
 *
 * What gets copied is not obvious, and getting it wrong fails in a way that
 * is easy to miss. A Next static export writes three things per route:
 *
 *   out/admin.html            the page
 *   out/admin.txt             its RSC payload
 *   out/admin/__next.*        more payload files, in a directory named
 *                             after the route
 *
 * Copy only the `.html` files and hard loads keep working while client-side
 * navigation silently falls back to a full reload — or breaks. So the whole
 * `out/admin/` directory comes across, plus the shared `out/_next/` assets
 * and the rendered 404 page the backend serves for unknown admin paths.
 */
import { cp, mkdir, rm, stat } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = join(REPO_ROOT, "out");
const DESTINATION = join(REPO_ROOT, "backend", "public");

/** `required: false` for the pieces an export may legitimately not produce. */
const ENTRIES = [
  { path: "admin.html", required: true },
  { path: "admin.txt", required: false },
  { path: "admin", required: true },
  { path: "_next", required: true },
  // Serving this is what keeps a mistyped /admin/... URL looking like the
  // portal rather than returning the API's JSON error envelope.
  { path: "404.html", required: false },
];

async function exists(path) {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  if (!(await exists(SOURCE))) {
    throw new Error(
      `No export at ${SOURCE}. Run \`npm run build\` first — \`npm run build:admin\` does both.`,
    );
  }

  // Replaced wholesale rather than merged: a stale admin page left behind by
  // a previous build would be served in preference to nothing, and a route
  // deleted from the app would go on existing.
  await rm(DESTINATION, { recursive: true, force: true });
  await mkdir(DESTINATION, { recursive: true });

  const copied = [];
  for (const entry of ENTRIES) {
    const from = join(SOURCE, entry.path);
    if (!(await exists(from))) {
      if (entry.required) {
        throw new Error(
          `Expected ${from} in the export and it is not there. ` +
            "Is src/app/(admin)/admin still part of the app, and is " +
            "`trailingSlash: false` still set in next.config.ts?",
        );
      }
      continue;
    }
    await cp(from, join(DESTINATION, entry.path), { recursive: true });
    copied.push(entry.path);
  }

  console.log(`Copied ${copied.join(", ")} -> ${DESTINATION}`);
}

main().catch((error) => {
  console.error(error.message ?? error);
  process.exit(1);
});
