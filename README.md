# Norbert Mountain Guide — Frontend

A static Next.js site (`output: "export"` in `next.config.ts` — no server runtime,
no Route Handlers, no Server Actions). The four forms (registration, feedback,
skill assessment, waiver) POST directly from the browser to the Fastify
backend in `../backend`, which is a separate origin — see that project's
README for the API contract.

## Prerequisites

- Node.js 22 or newer
- The backend running somewhere reachable (`../backend`, `npm run dev`)

## Installation

```bash
npm install
cp .env.local.example .env.local   # or create .env.local directly
```

```
NEXT_PUBLIC_API_URL=http://localhost:4000
```

This is inlined into the static bundle at **build time** — there is no
server to read it at request time. Point it at the backend's real origin
before building for a deployment; `src/lib/api.ts` falls back to
`http://localhost:4000` only when the variable is unset, which is a
development convenience, never a production default.

## Development

```bash
npm run dev          # Turbopack (default)
npm run dev:webpack  # webpack, if Turbopack misbehaves locally
```

## Build

```bash
npm run build
```

This runs `next build --webpack`, **not** the Turbopack build `next build`
would otherwise use by default. Turbopack's production build on this Next.js
version (16.2.9) was observed to fail intermittently while compiling
`src/app/layout.tsx`'s `next/font/google` fonts:

```
Error while looking up import map: next/font/google queries have exactly one entry
```

This is not deterministic — of several consecutive `next build` runs with no
code changes in between, most succeeded and one failed with the error above,
all while compiling the same font setup. The most likely cause is a
Turbopack/`next/font/google` interaction that's sensitive to the Google
Fonts fetch at build time (a slow or retried request racing the import-map
lookup), but this isn't confirmed — it reproduces from `layout.tsx`'s font
setup alone, unrelated to any form/API work. A flaky production build is
worse than a slightly slower reliable one, so `build` is pinned to webpack,
which did not reproduce the failure across the same runs. `npm run
build:turbopack` is kept around to re-check Turbopack periodically (a newer
Next.js patch, or simply more runs, might show it's already fixed or was a
one-off); switch `build` back once that's confirmed over enough runs to
trust it in CI.

Output goes to `out/` — plain static files, deployable to any static host
(the backend's CORS allowlist must include wherever that ends up, via
`CORS_ALLOWED_ORIGINS`).

## The admin portal

The portal lives in this app, under `src/app/(admin)/admin/`, but it is
**not** deployed with the rest of it. It is served by the Fastify backend,
and that is the point: the pages and the API then share an origin, so the
session cookie is first-party and can be `SameSite=Strict`. Served from the
public static host it would be a login form on an origin with no cookie, no
Content-Security-Policy and no `X-Robots-Tag`.

```bash
npm run build:admin          # next build, then copy out/admin* into backend/public/
npm run check:public-export  # refuses a directory that still carries out/admin*
```

Working on it locally means going through the backend, not `next dev`: the
API paths are relative, so on `localhost:3000` they would resolve against the
frontend dev server and 404. Run `npm run build:admin`, then the backend with
`ADMIN_ENABLED=true` and `ADMIN_ORIGIN` set to the backend's own origin
(`http://localhost:4000`), and open `/admin` there.

`scripts/copy-admin.mjs` takes `out/admin.html`, `out/admin.txt`, the whole
`out/admin/` directory, `out/_next/` and `out/404.html`. Copying only the
`.html` files is the easy mistake: hard loads keep working while client-side
navigation quietly breaks, because each route's `__next.*` payload files live
in the directory beside it.

**Before uploading `out/` to the public host, run
`npm run check:public-export`** (Risk 11 in the implementation plan). It
exits non-zero while any `admin*` entry is still there. Nothing in the portal
is secret — the API is gated server-side and the UI is a thin client that
cannot grant itself access — but a second copy at an unintended address is
worth not having.

Three constraints shape the portal's code, all of them downstream of
`output: "export"`:

- **Records are addressed by query string** (`/admin/waivers?id=…`), never by
  a `[id]` segment. A dynamic segment would need `generateStaticParams`, i.e.
  a build-time list of every record that will ever exist.
- **Every list page wraps its view in `<Suspense>`.** They call
  `useSearchParams`, and a prerendered page that does so without a boundary
  fails the production build outright.
- **`src/lib/admin/adminApi.ts` deliberately does not import `API_BASE_URL`.**
  Its paths are relative, which is what keeps the calls same-origin and out of
  CORS.

One rule is not a Next.js constraint and matters more than any of them: the
UI must never fetch a waiver's detail on hover or in anticipation. That
endpoint writes an audit row, and `audit_log` forbids both DELETE and UPDATE,
so a prefetch would write permanent rows at pointer speed. See the backend
README's "Auditing, and why lists write nothing".

## Linting and type checking

```bash
npm run lint
npx tsc --noEmit
```

## Project notes

- `src/components/forms/Fields.tsx` — shared, uncontrolled form controls.
  `AntiSpamFields` renders the honeypot (`website`) and render-timestamp
  (`_t`) inputs every form submits; see `backend/src/lib/honeypot.ts` for how
  the backend evaluates them.
- `src/lib/formData.ts` — turns a submitted `<form>` into the backend's exact
  wire JSON shape, including dropping an untouched `<select>`'s blank
  placeholder value (the backend's optional enum fields only treat `undefined`
  as absent, not `""`).
- `src/lib/api.ts` / `src/hooks/useFormSubmit.ts` — POSTs to `/api/v1/*`,
  surfaces the backend's `fieldErrors` back onto the right input by its wire
  name, and never invents a signer email address for the waiver form (it has
  none) — see the backend README's "Waiver compliance notes" for that gap.
