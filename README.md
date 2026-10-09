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
