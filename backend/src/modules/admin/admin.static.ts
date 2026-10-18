/*
 * Serving the admin SPA, and the Content-Security-Policy that comes with it.
 *
 *   GET /admin          -> public/admin.html
 *   GET /admin.txt      -> public/admin.txt        (the route's RSC payload)
 *   GET /admin/*        -> a real file under public/admin/, else <path>.html
 *   GET /_next/*        -> the build's shared assets
 *
 * This is the point where the backend stops being a JSON API. `src/app.ts`
 * disables helmet's CSP with the comment "the API only ever returns JSON",
 * which is no longer true for these four routes — so they carry their own,
 * set on this scope and nowhere else.
 *
 * Registered only when ADMIN_ENABLED. Everything here lives in its own
 * encapsulated scope, so the headers, the rate-limit exemption and the
 * quieter log level apply to the SPA and to nothing that serves data.
 */
import { statSync } from "node:fs";
import { dirname, isAbsolute, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

import fastifyStatic from "@fastify/static";
import type { FastifyInstance, FastifyReply } from "fastify";

import type { Env } from "../../config/env.js";

const here = dirname(fileURLToPath(import.meta.url));

/**
 * The package root. This file runs from `src/modules/admin` under tsx and
 * from `dist/modules/admin` after a build, so walk up three levels either
 * way — the same trick `src/db/migrate.ts` uses to find `drizzle/`, and for
 * the same reason: on Render the start command's `cd` decides
 * `process.cwd()`, so resolving from there would work under exactly one of
 * the two.
 */
const PACKAGE_ROOT = resolve(here, "../../..");

/** Where the built SPA actually lives, with a relative setting resolved. */
export function resolveAdminStaticDir(env: Env): string {
  return isAbsolute(env.ADMIN_STATIC_DIR)
    ? env.ADMIN_STATIC_DIR
    : resolve(PACKAGE_ROOT, env.ADMIN_STATIC_DIR);
}

/*
 * The policy, not the mechanism, is the hard part here.
 *
 * Next's static export inlines its own bootstrap script into every page, and
 * `enableCSPNonces` cannot help a file that was rendered at build time — a
 * nonce has to differ per response. So `script-src` keeps 'unsafe-inline',
 * and the rest of the policy is tightened to compensate: nothing may be
 * loaded from, posted to, or framed by anywhere but this origin.
 */
export const ADMIN_CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self' data:",
  // The portal talks to its own API and nothing else, so an injected script
  // has nowhere to send what it reads.
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
].join("; ");

/** Content-hashed by the build, so these may be cached indefinitely. */
const IMMUTABLE_CACHE_CONTROL = "public, max-age=31536000, immutable";

export interface AdminStaticOptions {
  /** Overrides the directory derived from the environment. Tests use it. */
  root?: string;
}

/**
 * Rejects anything that is not a plain relative path under the static root.
 *
 * The value arrives already percent-decoded, because Fastify's router decodes
 * wildcard parameters before a handler sees them — so `%2e%2e%2f` is `../` by
 * the time it gets here and the checks below catch it. It is deliberately NOT
 * decoded a second time: decoding twice is its own traversal bug, since
 * `%252e%252e` would then become `..` after passing these checks.
 *
 * Dot-prefixed segments go too. They are not traversal, but nothing the build
 * emits begins with a dot, and a stray `.env` under the served root should
 * not be fetchable.
 */
export function safeRelativePath(raw: string): string | null {
  if (raw.includes("\0")) return null;
  // Windows treats a backslash as a separator and `C:` as a root, so both are
  // rejected regardless of the platform this happens to be running on.
  if (raw.includes("\\")) return null;
  if (/^[A-Za-z]:/.test(raw)) return null;
  if (raw.startsWith("/")) return null;
  if (isAbsolute(raw)) return null;

  const segments = raw.split("/").filter((segment) => segment !== "");
  for (const segment of segments) {
    if (segment === "." || segment === "..") return null;
    if (segment.startsWith(".")) return null;
  }

  return segments.join("/");
}

/**
 * The check that cannot be argued with: resolve the candidate and confirm it
 * is still inside the root. `safeRelativePath` should already have made this
 * unreachable; it is here because "should" is not a security property.
 */
function resolveWithin(root: string, relative: string): string | null {
  const full = resolve(root, relative);
  if (full !== root && !full.startsWith(root + sep)) return null;
  return full;
}

function isFile(path: string): boolean {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
}

export async function registerAdminStatic(
  app: FastifyInstance,
  options: AdminStaticOptions = {},
): Promise<void> {
  const root = options.root ?? resolveAdminStaticDir(app.env);

  // Fail here, with a sentence that says what to do, rather than letting
  // @fastify/static raise an ENOENT whose message is a bare path.
  let rootIsDirectory: boolean;
  try {
    rootIsDirectory = statSync(root).isDirectory();
  } catch {
    rootIsDirectory = false;
  }
  if (!rootIsDirectory) {
    throw new Error(
      "Invalid admin portal configuration:\n" +
        `  - ADMIN_STATIC_DIR: no directory at ${root}. The admin interface is built by ` +
        "`npm run build:admin` from the repository root, which writes it there. Point " +
        "ADMIN_STATIC_DIR somewhere else, or set ADMIN_ENABLED=false to turn the portal off.",
    );
  }

  await app.register(async (scope) => {
    await scope.register(fastifyStatic, {
      root,
      // We route every request ourselves. The plugin is here for
      // `reply.sendFile` — its content types, etags and range handling — and
      // for nothing else, so no route exists under this prefix that we did
      // not write.
      serve: false,
      dotfiles: "deny",
      serveDotFiles: false,
      index: false,
      // Set per response below: the shell and the payloads must not be
      // cached, the content-hashed assets should be cached forever.
      cacheControl: false,
    });

    /*
     * The headers that make this scope different from the JSON API. Set on
     * the scope rather than matched by path, so a route added here cannot be
     * the one that forgot them.
     */
    scope.addHook("onSend", async (_request, reply) => {
      reply.header("content-security-policy", ADMIN_CSP);
      // The global policy is `cross-origin`, which is right for a public API
      // and wrong for a portal: these responses should not be embeddable by
      // another site at all.
      reply.header("cross-origin-resource-policy", "same-origin");
      reply.header("x-frame-options", "DENY");
      reply.header("x-robots-tag", "noindex, nofollow");
      /*
       * And strip the CORS headers the global policy added, for the same
       * reason the API scope does (admin.routes.ts): the public site's origin
       * is allowlisted, and nothing under /admin should be readable by its
       * JavaScript. The bytes here are not secret — they are a login form —
       * but "the whole admin tree is same-origin only" is a far easier rule
       * to keep true than one with an exception in it.
       */
      reply.removeHeader("access-control-allow-origin");
      reply.removeHeader("access-control-allow-credentials");
    });

    /*
     * Exempt from the global 100/15min limit (src/app.ts), which is sized for
     * someone filling in one contact form. A single page load of a static
     * export is 20-40 requests, so that limit would not merely throttle the
     * portal — a 429 passes through setErrorHandler, so the browser would
     * start receiving JSON error envelopes where it asked for JavaScript.
     *
     * `logLevel: "warn"` is the same proportion argument: assets would
     * otherwise roughly double this service's log volume.
     */
    const assetRoute = { config: { rateLimit: false as const }, logLevel: "warn" as const };

    scope.get("/admin", assetRoute, async (_request, reply) => send(reply, root, "admin.html"));

    // The RSC payload for `/admin` itself, which the export writes beside the
    // HTML rather than inside the directory. Without it, client-side
    // navigation back to the dashboard fails while hard loads still work.
    scope.get("/admin.txt", assetRoute, async (_request, reply) =>
      send(reply, root, "admin.txt"),
    );

    scope.get<{ Params: { "*": string } }>("/admin/*", assetRoute, async (request, reply) => {
      const rest = request.params["*"] ?? "";
      // `/admin/` is the dashboard, same as `/admin`.
      if (rest === "") return send(reply, root, "admin.html");

      const relative = safeRelativePath(rest);
      if (relative === null) return notFound(reply, root);

      /*
       * The export's own resolution order, and the one Next documents for
       * nginx (`try_files $uri $uri.html`): `/admin/waivers` is the file
       * `admin/waivers.html`, while `/admin/waivers/__next._tree.txt` exists
       * under exactly that name. It depends on `trailingSlash: false` in
       * next.config.ts — with that true the export writes
       * `waivers/index.html` instead and every route here 404s.
       */
      if (isFileUnder(root, `admin/${relative}`)) return send(reply, root, `admin/${relative}`);
      if (isFileUnder(root, `admin/${relative}.html`)) {
        return send(reply, root, `admin/${relative}.html`);
      }

      return notFound(reply, root);
    });

    scope.get<{ Params: { "*": string } }>("/_next/*", assetRoute, async (request, reply) => {
      const relative = safeRelativePath(request.params["*"] ?? "");
      if (relative === null) return notFound(reply, root);

      const target = `_next/${relative}`;
      if (!isFileUnder(root, target)) return notFound(reply, root);

      reply.header("cache-control", IMMUTABLE_CACHE_CONTROL);
      return send(reply, root, target, { cacheControl: false });
    });
  });
}

/** True when `relative` names a real file that is genuinely inside `root`. */
function isFileUnder(root: string, relative: string): boolean {
  const full = resolveWithin(root, relative);
  return full !== null && isFile(full);
}

/** Sends a file after proving, once more, that it is inside `root`. */
function send(
  reply: FastifyReply,
  root: string,
  relative: string,
  options: { cacheControl?: boolean } = {},
): FastifyReply {
  if (!isFileUnder(root, relative)) return notFound(reply, root);

  // Nothing under /admin is cacheable: the shell decides what the operator
  // sees, and a stale one after a deploy is a confusing way to be logged out.
  // Overridden by the caller for the content-hashed assets.
  if (options.cacheControl !== false) reply.header("cache-control", "no-store");

  return reply.sendFile(relative);
}

/**
 * The export ships a rendered 404 page; serving it keeps a mistyped admin URL
 * looking like the portal rather than returning the API's JSON envelope into
 * a browser window. When it is absent, the ordinary 404 handler answers.
 */
function notFound(reply: FastifyReply, root: string): FastifyReply {
  if (isFileUnder(root, "404.html")) {
    reply.header("cache-control", "no-store");
    return reply.status(404).sendFile("404.html");
  }
  reply.callNotFound();
  return reply;
}
