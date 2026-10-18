/*
 * The real exported bundle, served by the real static routes.
 *
 * Phase 5 built the server against a fixture with the shapes a Next export
 * is documented to produce. This checks it against one an actual
 * `npm run build:admin` produced — because the two have already differed
 * once: the export nests further than expected, writing payload directories
 * like `admin/__next.!KGFkbWluKQ/admin/__PAGE__.txt`, and chunk paths that
 * carry the route group's parentheses (`/_next/static/chunks/app/(admin)/…`).
 * Neither shape appears in the fixture, and neither would be caught by it.
 *
 * Skips itself when `backend/public/` is absent, the way
 * test/lib/email/mailpit.integration.test.ts skips without Mailpit: the
 * bundle is a build artefact, not something in the repository, so a clone
 * that has not run the frontend build must still get a green suite.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

import { adminEnv, buildTestApp, type TestApp } from "../../helpers/buildTestApp.js";

const BUNDLE = resolve(import.meta.dirname, "../../../public");

function isDirectory(path: string): boolean {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}

const built = isDirectory(BUNDLE) && isDirectory(join(BUNDLE, "admin"));

/** Every file under `dir`, as paths relative to it, with `/` separators. */
function walk(dir: string, prefix = ""): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) out.push(...walk(join(dir, entry.name), relative));
    else out.push(relative);
  }
  return out;
}

describe.runIf(built)("the exported admin bundle", () => {
  let harness: TestApp;

  beforeAll(async () => {
    harness = await buildTestApp(await adminEnv(), { adminStaticDir: BUNDLE });
  });

  afterAll(async () => {
    await harness.close();
  });

  function get(url: string) {
    return harness.app.inject({ method: "GET", url });
  }

  it("serves the dashboard, and it is the exported page", async () => {
    const response = await get("/admin");

    expect(response.statusCode).toBe(200);
    expect(response.headers["content-type"]).toMatch(/^text\/html/);
    // The export's own marker, rather than anything this test could satisfy
    // by accident.
    expect(response.body).toContain("__next_f");
    expect(response.body).toContain("<title>Admin");
  });

  it("carries the noindex metadata the layout declares", async () => {
    const body = (await get("/admin")).body;

    expect(body).toMatch(/<meta name="robots" content="[^"]*noindex/);
  });

  it.each([
    "/admin/registrations",
    "/admin/feedback",
    "/admin/skill-assessments",
    "/admin/waivers",
    "/admin/audit",
  ])("serves %s as HTML on a hard load", async (url) => {
    const response = await get(url);

    expect(response.statusCode).toBe(200);
    expect(response.headers["content-type"]).toMatch(/^text\/html/);
    expect(response.body).not.toContain('"ok":false');
  });

  /*
   * The failure this guards against is quiet: miss these and hard loads keep
   * working while client-side navigation breaks, which nobody notices until
   * the portal is in use.
   */
  it("serves every payload file the export wrote under admin/", async () => {
    const files = walk(join(BUNDLE, "admin"));
    expect(files.length).toBeGreaterThan(10);

    for (const file of files) {
      const response = await get(`/admin/${file.split("/").map(encodeURIComponent).join("/")}`);
      expect(response.statusCode, `/admin/${file}`).toBe(200);
    }
  });

  it("serves the dashboard's own payload, which sits beside the HTML", async () => {
    const response = await get("/admin.txt");

    expect(response.statusCode).toBe(200);
  });

  /*
   * The route group's parentheses end up in the chunk path verbatim
   * (`/_next/static/chunks/app/(admin)/admin/page-….js`). Worth asserting
   * separately: a path sanitizer that rejected them would break the portal
   * while leaving every page's HTML loading perfectly.
   */
  it("serves every asset the dashboard references, parentheses and all", async () => {
    const html = readFileSync(join(BUNDLE, "admin.html"), "utf8");
    // Split on the delimiters an asset path can sit between rather than
    // matching one: the paths contain parentheses, and the inlined RSC
    // payload repeats them inside escaped quotes.
    const assets = [
      ...new Set(html.split(/["'\\\s]/).filter((part) => part.startsWith("/_next/static/"))),
    ];

    expect(assets.length).toBeGreaterThan(5);
    expect(assets.some((path) => path.includes("(admin)"))).toBe(true);

    for (const asset of assets) {
      const response = await get(asset);
      expect(response.statusCode, asset).toBe(200);
    }
  });

  it("caches the content-hashed assets and refuses to cache the pages", async () => {
    const html = readFileSync(join(BUNDLE, "admin.html"), "utf8");
    const asset = html
      .split(/["'\\\s]/)
      .find((part) => part.startsWith("/_next/static/chunks/") && part.endsWith(".js"));
    expect(asset).toBeTruthy();

    expect((await get(asset as string)).headers["cache-control"]).toBe(
      "public, max-age=31536000, immutable",
    );
    expect((await get("/admin")).headers["cache-control"]).toBe("no-store");
  });

  it("answers an unknown admin path with the exported 404 page", async () => {
    const response = await get("/admin/not-a-real-page");

    expect(response.statusCode).toBe(404);
    expect(response.headers["content-type"]).toMatch(/^text\/html/);
  });

  it("still refuses to walk out of the bundle", async () => {
    for (const url of [
      "/admin/../package.json",
      "/admin/%2e%2e%2fpackage.json",
      "/_next/../../package.json",
    ]) {
      const response = await get(url);
      expect(response.statusCode, url).toBe(404);
      expect(response.body, url).not.toContain("norbert-mountain-backend");
    }
  });

  it("gates the API the bundle talks to, bundle or no bundle", async () => {
    const response = await get("/api/v1/admin/stats");

    expect(response.statusCode).toBe(401);
    expect(response.json().error.code).toBe("UNAUTHORIZED");
  });
});
