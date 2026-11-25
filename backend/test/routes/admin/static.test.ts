/*
 * Serving the admin SPA from the API origin.
 *
 * The point of doing this at all is that the session cookie is then
 * first-party, which is what SameSite=Strict rests on. The cost is that this
 * service now returns HTML and JavaScript, so three things that were true of
 * a JSON-only API have to be re-established here: a Content-Security-Policy
 * (helmet's is globally off), a path that cannot be walked out of, and a rate
 * limit that does not answer a request for a script with a JSON envelope.
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resolve } from "node:path";

import { buildApp } from "../../../src/app.js";
import { parseEnv } from "../../../src/config/env.js";
import {
  ADMIN_CSP,
  resolveAdminStaticDir,
  safeRelativePath,
} from "../../../src/modules/admin/admin.static.js";
import {
  adminEnv,
  buildTestApp,
  TEST_ADMIN_STATIC_DIR,
  type TestApp,
} from "../../helpers/buildTestApp.js";
import { TEST_DATABASE_URL } from "../../helpers/testDatabase.js";

let harness: TestApp;

beforeEach(async () => {
  harness = await buildTestApp(await adminEnv());
});

afterEach(async () => {
  await harness.close();
});

function get(url: string, headers: Record<string, string> = {}) {
  return harness.app.inject({ method: "GET", url, headers });
}

describe("the pages", () => {
  it("serves the dashboard shell at /admin", async () => {
    const response = await get("/admin");

    expect(response.statusCode).toBe(200);
    expect(response.headers["content-type"]).toMatch(/^text\/html/);
    expect(response.body).toContain("admin shell");
  });

  /*
   * The one that matters for a hard refresh. `/admin/waivers` is not a file;
   * the export wrote `admin/waivers.html`. Without the mapping a browser
   * reloading a sub-page would receive the API's JSON 404 envelope, which
   * looks like the portal is broken rather than like a routing detail.
   */
  it("maps a sub-route to its exported .html, not a JSON envelope", async () => {
    const response = await get("/admin/waivers");

    expect(response.statusCode).toBe(200);
    expect(response.headers["content-type"]).toMatch(/^text\/html/);
    expect(response.body).toContain("waivers page");
    expect(response.body).not.toContain('"ok":false');
  });

  it("treats /admin/ the same as /admin", async () => {
    const response = await get("/admin/");

    expect(response.statusCode).toBe(200);
    expect(response.body).toContain("admin shell");
  });

  it("serves the payload files client-side navigation fetches", async () => {
    // Beside the HTML for a top-level route...
    expect((await get("/admin.txt")).body).toContain("admin-payload");
    expect((await get("/admin/waivers.txt")).body).toContain("waivers-payload");
    // ...and inside the route's own directory for the nested ones, including
    // the odd `__next.!KGVuKQ` spelling the export actually emits.
    expect((await get("/admin/waivers/__next._tree.txt")).body).toContain("tree-payload");
    expect((await get("/admin/waivers/__next.!KGVuKQ")).body).toContain("rsc-payload");
  });

  it("serves the shared build assets under /_next", async () => {
    const response = await get("/_next/static/chunks/main-0123456789abcdef.js");

    expect(response.statusCode).toBe(200);
    expect(response.body).toContain("admin bundle");
  });

  it("answers an unknown admin path with the exported 404 page", async () => {
    const response = await get("/admin/not-a-page");

    expect(response.statusCode).toBe(404);
    expect(response.headers["content-type"]).toMatch(/^text\/html/);
    expect(response.body).toContain("not found");
  });
});

/*
 * The copy step that fills `backend/public/` takes the admin pages and the
 * shared assets, so a deployment may well have no rendered 404 page. The
 * fallback then has to be the ordinary handler rather than a crash.
 */
describe("without an exported 404 page", () => {
  it("falls back to the API's own 404", async () => {
    const bare = await buildTestApp(await adminEnv(), {
      adminStaticDir: resolve(import.meta.dirname, "../../fixtures/admin-static-bare"),
    });

    try {
      expect((await bare.app.inject({ method: "GET", url: "/admin" })).body).toContain(
        "bare admin shell",
      );

      const missing = await bare.app.inject({ method: "GET", url: "/admin/not-a-page" });
      expect(missing.statusCode).toBe(404);
      expect(missing.headers["content-type"]).toMatch(/^application\/json/);
      expect(missing.json().error.code).toBe("NOT_FOUND");
    } finally {
      await bare.close();
    }
  });
});

describe("caching", () => {
  // A cached shell after a deploy is a confusing way to be logged out.
  it("forbids caching the HTML and the payloads", async () => {
    expect((await get("/admin")).headers["cache-control"]).toBe("no-store");
    expect((await get("/admin/waivers")).headers["cache-control"]).toBe("no-store");
    expect((await get("/admin.txt")).headers["cache-control"]).toBe("no-store");
  });

  // Those filenames carry a content hash, so the URL changes when the file
  // does and there is nothing to go stale.
  it("lets the content-hashed assets be cached indefinitely", async () => {
    const response = await get("/_next/static/css/0123456789abcdef.css");

    expect(response.headers["cache-control"]).toBe("public, max-age=31536000, immutable");
  });
});

describe("the headers that replace helmet's disabled CSP", () => {
  it.each(["/admin", "/admin/waivers", "/_next/static/chunks/main-0123456789abcdef.js"])(
    "are present on %s",
    async (url) => {
      const response = await get(url);

      expect(response.headers["content-security-policy"]).toBe(ADMIN_CSP);
      expect(response.headers["cross-origin-resource-policy"]).toBe("same-origin");
      expect(response.headers["x-frame-options"]).toBe("DENY");
      expect(response.headers["x-robots-tag"]).toBe("noindex, nofollow");
    },
  );

  it("keeps the policy restrictive everywhere it can be", () => {
    // `script-src` has to allow inline: the export bakes its bootstrap into
    // every page and a nonce cannot be baked in with it. Everything else is
    // where the lost ground is made back, so each of these is load-bearing.
    expect(ADMIN_CSP).toContain("default-src 'self'");
    expect(ADMIN_CSP).toContain("connect-src 'self'");
    expect(ADMIN_CSP).toContain("object-src 'none'");
    expect(ADMIN_CSP).toContain("base-uri 'none'");
    expect(ADMIN_CSP).toContain("frame-ancestors 'none'");
    expect(ADMIN_CSP).toContain("form-action 'self'");
    expect(ADMIN_CSP).not.toContain("unsafe-eval");
  });

  /*
   * The portal's responses must not be embeddable, but the public API's
   * should stay reachable from the static site on its own origin. Both
   * policies exist at once, which is the reason this is a scope hook rather
   * than a change to the global helmet options.
   */
  it("leaves the public API's own headers alone", async () => {
    const response = await get("/healthz");

    expect(response.headers["cross-origin-resource-policy"]).toBe("cross-origin");
    expect(response.headers["content-security-policy"]).toBeUndefined();
    expect(response.headers["x-robots-tag"]).toBeUndefined();
  });
});

describe("path traversal", () => {
  it.each([
    ["a plain ../", "/admin/../package.json"],
    ["several", "/admin/../../../package.json"],
    ["percent-encoded", "/admin/%2e%2e%2fpackage.json"],
    ["doubly encoded", "/admin/%252e%252e%252fpackage.json"],
    ["mixed in", "/admin/waivers/../../package.json"],
    ["a backslash", "/admin/..\\package.json"],
    ["under _next", "/_next/../../package.json"],
  ])("refuses %s", async (_label, url) => {
    const response = await get(url);

    expect(response.statusCode).toBe(404);
    expect(response.body).not.toContain("norbert-mountain-backend");
  });

  it("refuses a dotfile that happens to sit in the served directory", async () => {
    const response = await get("/admin/../.hidden-secret");

    expect(response.statusCode).toBe(404);
    expect(response.body).not.toContain("SHOULD_NEVER_BE_SERVED");
  });

  describe("the sanitizer itself", () => {
    it.each([
      "..",
      "../x",
      "a/../../b",
      ".",
      "./x",
      ".hidden",
      "a/.hidden/b",
      "/etc/passwd",
      "C:/Windows/win.ini",
      "a\\b",
      "a\0b",
    ])("rejects %j", (input) => {
      expect(safeRelativePath(input)).toBeNull();
    });

    it.each([
      ["waivers.html", "waivers.html"],
      ["waivers/__next._tree.txt", "waivers/__next._tree.txt"],
      ["waivers/__next.!KGVuKQ", "waivers/__next.!KGVuKQ"],
      // Empty segments collapse rather than being rejected: `//` is a typo,
      // not an attack, and it resolves to the same file either way.
      ["a//b", "a/b"],
      ["", ""],
    ])("accepts %j", (input, expected) => {
      expect(safeRelativePath(input)).toBe(expected);
    });
  });
});

describe("the rate limit", () => {
  /*
   * Risk 4 from the plan, and the reason the exemption is not a nicety: the
   * global limit is 100 per 15 minutes, sized for someone filling in a
   * contact form, while one page load of a static export is 20-40 requests.
   * A 429 would also pass through setErrorHandler, so the browser would
   * receive a JSON error envelope where it asked for JavaScript.
   */
  it("does not apply to the SPA, at well past the global limit", async () => {
    for (let i = 0; i < 150; i += 1) {
      const response = await get("/_next/static/chunks/main-0123456789abcdef.js");
      if (response.statusCode !== 200) {
        throw new Error(`asset request ${i} returned ${response.statusCode}: ${response.body}`);
      }
    }

    const page = await get("/admin");
    expect(page.statusCode).toBe(200);
    expect(page.body).toContain("admin shell");
  });

  it("still applies to the public API", async () => {
    const codes = new Set<number>();
    for (let i = 0; i < 120; i += 1) {
      codes.add((await get("/healthz")).statusCode);
    }

    expect(codes.has(429)).toBe(true);
  });
});

describe("when the portal is switched off", () => {
  it("serves nothing at /admin at all", async () => {
    const off = await buildTestApp();

    try {
      for (const url of ["/admin", "/admin/waivers", "/admin.txt", "/_next/static/x.js"]) {
        const response = await off.app.inject({ method: "GET", url });
        expect(response.statusCode, url).toBe(404);
        expect(response.headers["content-type"], url).toMatch(/^application\/json/);
      }
    } finally {
      await off.close();
    }
  });
});

describe("where the files are looked for", () => {
  /*
   * Resolved against this package, never against process.cwd(). On Render the
   * start command is `cd backend && node dist/index.js`, and under tsx it is
   * run from the package root — so a cwd-relative path would work in exactly
   * one of the two, and the failure would be a 404 on every admin page.
   */
  it("resolves a relative ADMIN_STATIC_DIR against the package root", () => {
    const env = parseEnv({
      NODE_ENV: "test",
      DATABASE_URL: TEST_DATABASE_URL,
      ADMIN_STATIC_DIR: "public",
    });

    const expected = resolve(import.meta.dirname, "../../../public");
    expect(resolveAdminStaticDir(env)).toBe(expected);

    // And still, from somewhere else entirely. Vitest happens to run from the
    // package root, so without moving the working directory the two answers
    // coincide and this would assert nothing.
    const original = process.cwd();
    try {
      process.chdir(resolve(import.meta.dirname, ".."));
      expect(resolveAdminStaticDir(env)).toBe(expected);
    } finally {
      process.chdir(original);
    }
  });

  it("leaves an absolute ADMIN_STATIC_DIR alone", () => {
    const absolute = resolve(import.meta.dirname, "../../fixtures/admin-static");
    const env = parseEnv({
      NODE_ENV: "test",
      DATABASE_URL: TEST_DATABASE_URL,
      ADMIN_STATIC_DIR: absolute,
    });

    expect(resolveAdminStaticDir(env)).toBe(absolute);
  });

  /*
   * Switching the portal on without building it is a configuration mistake,
   * and it should look like one at boot rather than like a broken portal
   * later. @fastify/static's own ENOENT names a path and nothing else.
   */
  it("refuses to boot when the directory is missing", async () => {
    const env = parseEnv({
      ...(await adminEnv({ ADMIN_STATIC_DIR: "does-not-exist" })),
      NODE_ENV: "test",
      LOG_LEVEL: "silent",
      DATABASE_URL: TEST_DATABASE_URL,
    });

    await expect(buildApp({ env, migrate: true })).rejects.toThrow(
      /ADMIN_STATIC_DIR: no directory at .*does-not-exist/,
    );
  });

  it("boots against the fixture the rest of these tests use", () => {
    expect(TEST_ADMIN_STATIC_DIR).toBe("test/fixtures/admin-static");
  });
});
