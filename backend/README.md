# Norbert Mountain Guide — Backend

API service for the Norbert Mountain Guide website. The frontend is a Next.js
**static export** (`output: "export"`), so it is served from a different origin
and talks to this service over CORS. That is why exact-origin allowlisting is
load-bearing rather than optional.

**Status: Phase 5 — all four form endpoints live.** `POST /api/v1/registrations`,
`/api/v1/feedback`, `/api/v1/skill-assessments` and `/api/v1/waivers` all
validate, persist, email and respond end-to-end. The waiver endpoint
additionally encrypts medical data at rest, renders an immutable signed PDF,
and enforces append-only storage — see "Waiver endpoint" and "Waiver
compliance notes" below.

## Prerequisites

- **Node.js 22 or newer** (`node -v`)
- npm 10+
- Docker Desktop — optional, only for the Mailpit mail catcher used with `EMAIL_TRANSPORT=smtp`

## Installation

```powershell
cd backend
npm install
Copy-Item .env.example .env
docker compose up -d postgres     # or point DATABASE_URL at your own server
npm run db:migrate
```

On bash/macOS/Linux use `cp .env.example .env`.

The backend needs a reachable **PostgreSQL** server. `docker compose up -d
postgres` starts one matching the `DATABASE_URL` in `.env.example`
(`postgres://norbert:norbert@localhost:5432/norbert`); otherwise set
`DATABASE_URL` to your own.

The `db:migrate` and `seed:content` scripts load `backend/.env` automatically.
An explicitly exported `DATABASE_URL` takes precedence, which is useful when
running them against a deployment database.

`npm run db:migrate` creates the tables, indexes and triggers. It does **not**
create the database itself — that must already exist. For the tests, also:

```powershell
docker compose exec postgres createdb -U norbert norbert_test
```

### Migrating from the old SQLite file

Earlier versions of this backend stored everything in
`data/norbert.sqlite`. To move an existing database over, after
`npm run db:migrate` has created the tables:

```powershell
npm run db:import-sqlite                 # dry run: reports what it would copy
npm run db:import-sqlite -- --apply      # copies it, then verifies the counts
```

The import is idempotent (`ON CONFLICT DO NOTHING`), never deletes or updates
anything — which is also all the append-only triggers would allow — opens the
SQLite file read-only, and copies each table inside its own transaction. It
reads SQLite through Node's built-in `node:sqlite`, so `better-sqlite3` is no
longer a dependency. The old file is left untouched; keep it until you are
satisfied, then delete it.

The defaults in `.env.example` are safe for local development. `.env` is
gitignored — never commit real secrets.

## Running the development server

```powershell
npm run dev
```

`tsx watch` reloads on change. The server listens on `http://localhost:4000`
with human-readable (pino-pretty) logs when `NODE_ENV=development`.

## Testing the endpoints

```powershell
curl.exe http://localhost:4000/healthz
# {"ok":true,"status":"healthy"}

curl.exe http://localhost:4000/readyz
# {"ok":true,"status":"ready","checks":{"database":{"status":"ok", ...}}}
```

`/readyz` queries a real table, so it returns **503** when the database is
missing, locked or simply not migrated yet. `/healthz` stays 200 in that case —
the process is alive, it just cannot serve traffic.

PowerShell note: use `curl.exe`, not `curl` — the latter is an alias for
`Invoke-WebRequest`, which takes different arguments.

Errors always use one envelope:

```json
{ "ok": false, "error": { "code": "NOT_FOUND", "message": "..." }, "requestId": "..." }
```

A validation error additionally carries `fieldErrors`, keyed by wire field
name — see "Form endpoints" below. Try a real submission:

```powershell
curl.exe -X POST http://localhost:4000/api/v1/registrations `
  -H "content-type: application/json" `
  -d '{"name":"Anna","email":"anna@example.at","consent":true}'
```

## Tests, type checking and the production build

```powershell
npm run db:generate # drizzle-kit: regenerate migrations after editing schema.ts
npm run db:migrate  # apply pending migrations
npm run db:studio   # browse the database in drizzle-studio
npm run typecheck   # tsc --noEmit
npm test            # vitest run
npm run test:watch  # vitest in watch mode
npm run build       # tsc -> dist/
npm start           # node dist/index.js
```

Tests drive the app through Fastify's `app.inject()`, so nothing binds a port
and no `.env` file is read — `buildApp({ env, database })` takes its config and
its database handle as arguments.

PostgreSQL has no `:memory:`, so the isolation the old SQLite suite got for
free is built explicitly: every test creates its own throwaway Postgres
**schema** inside `TEST_DATABASE_URL`, migrates into it from the same
`drizzle/` files as production, and drops it afterwards. The tests therefore
still exercise the real schema and the real triggers, and never see each
other's rows. `npm test` needs that database to exist:

```powershell
docker compose up -d postgres
docker compose exec postgres createdb -U norbert norbert_test
```

## Form validation

Each form has a module under `src/modules/<form>/` exporting:

- a **wire schema** (`z.object({...}).strict()`) using the exact field names
  the frontend submits — including hyphenated names (`ec-name`, `ec-phone`)
  and indexed checkbox names (`ack-0`..`ack-3`, `skill-0`..`skill-4`). Strict,
  so an unrecognized field is rejected rather than silently dropped.
- a `toXDomain()` mapper that runs **only after validation succeeds**,
  converting the wire shape into the camelCase domain shape the database
  expects (`src/db/schema.ts`).
- a `parseX()` convenience function combining both, throwing a 422 `AppError`
  on failure.

A validation failure's `fieldErrors` are keyed by the **original wire field
name** (see `src/lib/errors.ts`), so a frontend form can map an error straight
back onto the input by its `id` — no translation table needed.

`expedition` is deliberately a free-form string, not a closed enum: its
options come from `frontend/src/data/expeditions.ts`, and adding a trip there
should never require a matching backend deploy just to stop the field 422ing.
Every other select field (`group`, `experience`, `rating`, `recommend`,
`ability`, `years`, `avalanche`, `elevation`, `fitness`) is a strict
`z.enum(...)`, mirrored byte-for-byte — en-dashes included — from the
frontend in `src/lib/formOptions.ts`.

A checkbox (`src/lib/normalize.ts`'s `checkboxField`) never fails validation:
a native HTML checkbox that is left unticked is simply absent from submitted
form data, so "missing" is normalized to `false`, not rejected. The same
module's `collectIndexed()` gathers a fixed-length run of indexed fields
(`ack-0..3`, `skill-0..4`) into a positional boolean array, preserving order.

### Spam signals

`src/lib/honeypot.ts`'s `checkForSpam()` evaluates two independent signals —
deliberately **outside** of Zod validation, so a spam hit never surfaces as a
422 that would teach a bot which field to fix:

- `website` — a hidden field real users never see. Any non-blank value is spam.
- `_t` — a client-set render timestamp; a submission completed in under 2.5
  seconds (`MIN_FORM_FILL_MS`) is treated as spam.

A route handler is expected to call this once validation succeeds and, if it
reports spam, respond with an ordinary-looking success and silently discard
the submission — never persisting it and never revealing which signal tripped.

### Rate limiting

`src/lib/rateLimits.ts` defines the per-route configuration each route handler
attaches via Fastify's `config.rateLimit`: `FORM_RATE_LIMIT` (5 / 10 minutes)
for registration, feedback and skill assessment, and the tighter
`WAIVER_RATE_LIMIT` (3 / hour) for waivers. These sit inside the global
100/15-minute backstop already registered in `src/app.ts`.

### Keeping medical data out of the logs

The waiver's `medical` field is special-category health data. Two independent
layers keep it out of the log stream:

1. `src/app.ts`'s request serializer never includes the request body at all —
   so it can't appear in Fastify's own access log regardless of content.
2. `src/lib/logging.ts`'s `redactSensitiveFields()` is there for a handler
   that legitimately wants to log "submission received" with the other field
   data, for operability — it replaces `medical` with a placeholder before the
   log call.

`test/security.test.ts` proves this end-to-end: it builds a real app with its
log output captured, submits a payload containing a medical-notes secret
through a handler that deliberately logs the submitted fields, and asserts the
secret never appears in the captured log text.

## Database

PostgreSQL via Drizzle ORM. Postgres has native uuid, boolean, jsonb, bytea
and timestamptz types, but the schema deliberately keeps the conventions the
data was first written with, so a migrated row is byte-for-byte the row it was
before. The original SQLite note, which explains where they came from: SQLite
has no uuid, boolean, array, inet or timestamptz
types, so the schema uses these conventions throughout:

| Concept | Storage |
| --- | --- |
| id | `TEXT` holding a v4 UUID generated in the application |
| timestamp | `TEXT` holding an ISO-8601 UTC string |
| boolean | `INTEGER` 0/1 |
| list | JSON-encoded `TEXT` |
| IP address | `TEXT` |
| binary | `BLOB` |

Tables: `registrations`, `feedback_submissions`, `skill_assessments`, `waivers`
and `audit_log`.

Two columns exist specifically to survive content edits. `skill_assessments`
stores `skills_labels` alongside `skills`, and `waivers` stores
`acknowledgement_texts` alongside `acknowledgements`. Without those snapshots,
rewording a checkbox on the website would silently change the meaning of every
record already in the database.

### Waiver immutability

A signed waiver is a legal record. Migration `0001_waiver_append_only.sql`
installs PL/pgSQL triggers that make `waivers` and `audit_log` append-only:
deletes always abort, and an update aborts unless the only columns that changed
are

- `notification_sent_at`, `autoresponse_sent_at`, `email_error` — email bookkeeping
- `medical_*` — so a GDPR erasure can crypto-shred the health data, and a key
  rotation can re-wrap it
- `erasure_requested_at`, `erased_at` — the erasure trail itself

The trigger compares with `IS DISTINCT FROM` rather than `<>` (the Postgres
spelling of the `IS NOT` it used under SQLite), because
`NULL <> NULL` is NULL — a falsy result that would let a protected column be
quietly nulled out. The test suite covers that case explicitly.

The guard lives in the database, not in application code, so it holds even
against a direct `psql` session.

### Migrations

Migrations live in `drizzle/` and are applied in order. Editing
`src/db/schema.ts` means running `npm run db:generate` to produce a new
migration; never edit an applied one.

Migrations run automatically at boot in development and test, and **not** in
production — there, run `npm run db:migrate` as an explicit deploy step so a
schema change is never an accident of restarting a process.

## Email

Every form has a module under `src/lib/email/templates/` exporting:

- `render<Form>GuideNotification(domain, meta)` and
  `render<Form>UserConfirmation(domain, meta)` - each returns
  `{ subject, text, html }`. Every template renders BOTH bodies; there is no
  HTML-only or text-only path, so no recipient's mail client is left with a
  broken message.
- `build<Form>Emails(domain, meta, env)` - assembles the full `EmailMessage`s
  (to/from/replyTo) ready for `sendTransactionalEmails`. The guide's message
  has `replyTo` set to the submitter's address, so replying to the
  notification reaches them directly; the confirmation's `replyTo` is the
  guide's own address.

Two forms have a wrinkle worth knowing about:

- **Feedback** marks neither `name` nor `email` as required (see
  `frontend/src/app/feedback/page.tsx`), so `buildFeedbackEmails` returns
  `user: undefined` when no email was given - there is nothing to confirm to.
- **Waiver** collects no email address at all (its form has no email field).
  `buildWaiverEmails` therefore only ever returns a `guide` message;
  `renderWaiverUserConfirmation` still exists and is tested, so a recipient
  address has somewhere to plug into once one exists - a frontend change
  adding an email field, paired with the already-built and tested
  `recipientEmail`/`pdf` options on `buildWaiverEmails()` - without touching
  the template.

### Keeping the waiver's medical notes out of every email

The waiver carries special-category health data (`medical`). This is made
structurally hard to leak, not just policy: `WaiverNotificationData` (what the
waiver templates actually receive) has **no field capable of holding the
medical text** - only `medicalInfoProvided: boolean`. The one place a full
`WaiverDomain` (which does carry the raw text) is narrowed down to that shape
is `toWaiverNotificationData()`; nothing downstream of it can embed what it
was never given. The guide notification states explicitly that "the full
signed record, including any medical information declared, is not included in
this email" - the complete signed copy instead lives only in the database, as
an encrypted column plus an access-logged PDF (see "Waiver endpoint" below).

### Transports

`src/lib/email/transports/console.ts` logs the fully rendered message instead
of sending it - the default everywhere except a real deployment (`console` on
`EMAIL_TRANSPORT`), and always used in tests, so the suite never depends on
network access.

`src/lib/email/transports/smtp.ts` wraps Nodemailer. Points at Mailpit in
development (port 1025, no auth) and at a real provider in production via the
same `MAIL_*` settings - `auth` is only included when both `MAIL_USER` and
`MAIL_PASS` are set, since sending an empty credential to some servers is
worse than sending none.

`src/lib/email/transports/disabled.ts` (`disabled` on `EMAIL_TRANSPORT`) is a
stricter no-op than `console`: it never sends, never requires any `MAIL_*`
value to be set, and - unlike `console` - never logs the message body either,
only that a send was skipped. It exists for a development phase with no SMTP
server, Gmail account or any other provider reachable at all, where even
`console`'s dev-visibility logging is more than is wanted. Every route still
validates and persists normally under `disabled` - email is the only thing
that changes. A skipped send is reported through `EmailSendInfo.skipped`,
which `sendTransactionalEmails` treats as neither a success nor a failure:
`notificationSentAt`/`autoresponseSentAt` correctly stay `null` (nothing was
sent), and - unlike a real SMTP failure - `emailError` also stays `null`,
because turning email off on purpose is not a delivery problem (see
`summarizeEmailFailures` in `src/lib/submissionHelpers.ts`, and
`test/routes/disabledEmail.test.ts` for this proven against all four routes
through the real transport factory, not a test fake). `disabled` is rejected
at boot in production for the same reason `console` is - see "Environment
variables" below.

`createEmailTransport(env, logger)` in `src/lib/email/index.ts` picks between
the three; `src/app.ts` constructs it once at boot and exposes it as
`app.email` (constructing it never opens a connection - Nodemailer is lazy,
so this is safe even when `EMAIL_TRANSPORT=smtp` points at a server that
isn't running yet; only an actual `send()` or `verify()` call touches the
network).

### Sending without losing a submission to a mail blip

`sendTransactionalEmails(transport, logger, messages)` in
`src/lib/email/index.ts` sends every message independently via
`Promise.allSettled` and **never throws**. A submission is persisted (Phase
4-5) before any email is attempted, so a provider outage must never look like
the submission itself failed - and one message failing (say, the
autoresponder, if the guide's inbox briefly bounces) doesn't stop the other
from being tried. Every outcome is logged: a success as `email.sent`, a
failure as `email.send_failed` with the transport's own error message -
never with the message's `text`/`html`, so a future template bug can't turn a
delivery failure into a sensitive-data leak via the error log.

## Form endpoints

```
POST /api/v1/registrations
POST /api/v1/feedback
POST /api/v1/skill-assessments
```

(`POST /api/v1/waivers` follows a different, stricter sequence — see "Waiver
endpoint" below.) Each of the three routes above follows the same sequence, in
`src/modules/<form>/<form>.routes.ts`:

1. **Validate** the body against the form's wire schema (`strict()`, so an
   unrecognized field is rejected). A failure throws the 422 `AppError` from
   `src/lib/errors.ts`, which `src/app.ts`'s error handler turns into the
   envelope below.
2. **Check for spam** via `checkForSpam()` (`src/lib/honeypot.ts`). A hit
   returns the *same* 201 success envelope a real submission gets, but the row
   is never inserted and no email is ever sent — see "Spam handling" below.
3. **Persist** the mapped domain object, plus `submissionIp`/`userAgent`,
   into its table (`src/db/schema.ts`).
4. **Email** the guide notification and (when the form has a usable address)
   the user confirmation via `sendTransactionalEmails()`. Because that
   function never throws, a mail failure updates the row's `emailError`
   column but does not change the response — see "Email failure" below.
5. **Respond** `201` with the success envelope, using the row's own `id` and
   `createdAt` so the two always agree.

### Success — `201`

```json
{ "ok": true, "data": { "id": "9724a081-...", "submittedAt": "2026-10-09T11:58:01.778Z", "message": "Thank you — ..." } }
```

### Validation failure — `422`

```json
{
  "ok": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Some fields need attention.",
    "fieldErrors": { "email": ["Invalid email address"] }
  },
  "requestId": "e196ef51-..."
}
```

`fieldErrors` is keyed by the exact **wire** field name — `ec-name`, `ack-2`,
`skill-0` — never a camelCase guess, so a form page can index it directly by
the same `id` it used as the field's `name`.

### Spam handling

A honeypot hit or a too-fast submission returns the identical `201` success
envelope — a bot gets no signal that anything was detected — but:

- nothing is inserted into the table (every route's test suite asserts a row
  count of zero afterwards), and
- `sendTransactionalEmails` is never called, so no email goes out either.

### Email failure never fails the submission

If `sendTransactionalEmails` reports a failure for either message, the row is
still inserted and the response is still `201`; only the row's `emailError`
column records what went wrong (via `summarizeEmailFailures()` in
`src/lib/submissionHelpers.ts`), and `notificationSentAt`/`autoresponseSentAt`
are left `null` for whichever message didn't go out. The two emails are
independent: the guide notification failing doesn't stop the user
confirmation from being attempted, and vice versa.

Feedback's `email` field is optional, so when none was given there is no
"autoresponder failed" case to report — `buildFeedbackEmails` returns no
`user` message at all, and `autoresponseSentAt` simply stays `null` because it
was never attempted, not because it failed.

### Rate limiting

All three routes carry `FORM_RATE_LIMIT` (5 requests / 10 minutes per IP —
see `src/lib/rateLimits.ts`) via Fastify's per-route `config.rateLimit`, on
top of the global 100/15-minute backstop. Each route has its own bucket: using
up registration's quota does not affect feedback's.

### Testing a route without a real mail server

`test/helpers/buildTestApp.ts` builds a fully real app — real PostgreSQL
(in-memory, migrated), real validation, real rate limiting — with only the
email transport swapped for `test/helpers/fakeEmailTransport.ts`, an in-memory
fake that records every message and can be told to fail for a specific
recipient (`email.failFor.set(address, reason)`). This is what
`test/routes/*.test.ts` uses to assert both the success and the
failure-without-losing-the-submission paths deterministically.

## Waiver endpoint

```
POST /api/v1/waivers
```

A signed waiver is a legal record containing special-category health data, so
its route (`src/modules/waiver/waiver.routes.ts`) follows a stricter,
single-insert sequence instead of the plain form flow above:

1. **Validate shape** against `waiverWireSchema` (`strict()`).
2. **Check for spam** the same way the other forms do — a hit gets the
   identical `201` success envelope, with nothing persisted or emailed.
3. **Validate business rules** (`validateWaiverBusinessRules()` in
   `waiver.schema.ts`), which Zod's shape validation can't express: all four
   `ack-0`..`ack-3` must be `true`, and the typed `signature` must match `name`
   (case/whitespace-insensitive). Failures come back as the same `422`
   envelope, keyed by wire name (`ack-1`, `signature`).
4. **Build the complete record before the first write** — this is the part
   that differs most from the other three forms. `createWaiverRecord()`
   (`waiver.service.ts`) does, in order:
   - generate the row's UUID,
   - encrypt `medical` with AES-256-GCM if present (`src/lib/crypto.ts`),
     using the **row's own UUID as AAD** — so ciphertext can never be moved to
     a different row and decrypt successfully there,
   - compute a SHA-256 **canonical record hash** over only the legally
     material fields (`waiver.record.ts`) — explicitly excluding medical text
     in any form, plaintext or ciphertext; only a `medicalPresent: boolean`
     is included,
   - render the signed PDF (`waiver.pdf.ts`), which prints that hash,
   - run a **single INSERT** containing the complete row, including the PDF
     bytes and its own SHA-256.

   Nothing about a waiver is ever built across multiple writes, and nothing is
   inserted if any step above throws — including a missing or malformed
   `MEDICAL_ENCRYPTION_KEY`, which fails loudly rather than persisting a
   half-encrypted row.
5. **Email** only the guide, never the signer — see "Keeping the waiver's
   medical notes out of every email" above. The frontend's waiver form
   collects no email address, so there is no address to confirm to or attach
   the PDF to; `buildWaiverEmails()` accepts an optional `recipientEmail` and
   `pdf` precisely so a future signer-email field can light this up without
   touching the template, but the route never invents an address today.
6. **Respond** `201` with the same envelope shape as the other forms.

### Immutability

Once inserted, a waiver row cannot be updated except for its email-status and
erasure columns (see "Waiver immutability" above) — enforced by database
trigger, not application code. `test/routes/waiver.test.ts` proves this by
issuing a raw `UPDATE`/`DELETE` directly against the underlying
`pg` pool, bypassing the application entirely, and asserting
both throw.

### Medical data: encrypted at rest, decrypted only by an audited CLI

No HTTP code path ever decrypts medical data — `decryptWaiverMedical()`
exists in `waiver.service.ts` for operator tooling only, and is never imported
by anything under `src/modules/*/routes.ts` or `src/app.ts`. Two scripts use
it, each run manually by an operator, never by the server:

```powershell
npm run waiver:read-medical -- <waiverId> --actor "Your Name" --reason "why you're looking"
npm run waiver:erase-medical -- <waiverId> --actor "Your Name" --reason "why you're erasing"
```

- `src/scripts/read-waiver-medical.ts` looks up the row, decrypts
  `medical_ciphertext` using the row's own id as AAD, prints the plaintext to
  the operator's terminal, and — the write happens **before** the plaintext
  is printed, not after — records an `audit_log` entry
  (`action: "decrypt_medical"`) with the actor and reason the flags required.
  A row with no medical information on file short-circuits with a message and
  writes no audit entry at all, since nothing was decrypted. A wrong or
  rotated key makes AES-GCM's own tag check fail: the script throws
  (`Unsupported state or unable to authenticate data`), exits non-zero, prints
  no plaintext, and — because the throw happens before the audit write —
  leaves no audit entry for the failed attempt either.
- `src/scripts/erase-waiver-medical.ts` performs **crypto-shredding**: it
  nulls `medical_ciphertext`/`medical_iv`/`medical_tag`/`medical_key_id`, sets
  `medical_present` to `false`, stamps `erasure_requested_at`/`erased_at`, and
  writes an `audit_log` entry (`action: "erase_medical"`). It never touches
  `participant_name`, `acknowledgements`, `signature_typed`, `record_hash` or
  any other legally material column — the append-only trigger would reject
  the attempt if it tried.

Both scripts require `--actor` and `--reason`; `src/scripts/cliArgs.ts` parses
and validates them, refusing to run without both.

## Waiver compliance notes

**Everything in this section is a product/compliance decision made during
implementation, not a legal conclusion — it is flagged here specifically so
someone with GDPR/Austrian-law authority can review it before this goes live
with real signers.**

- **The rendered PDF deliberately omits the medical text itself.** It prints
  "Medical information declared: Yes/No" and nothing else — see the
  compliance-assumption comment at the top of `src/modules/waiver/waiver.pdf.ts`.
  The reasoning: the PDF is the artifact most likely to be forwarded, printed,
  or attached to an email by a human later, so keeping special-category health
  data **only** in the encrypted database column (never in a second, less
  carefully handled copy) was judged the safer default. A reviewer may
  conclude the PDF should instead be considered the authoritative signed
  record and therefore must include the medical declaration verbatim — that
  would require the PDF to be encrypted at rest as a whole (it currently isn't;
  only the `medical` column is), since it would then itself carry
  special-category data.
- **The canonical record hash excludes medical data entirely** (plaintext
  *and* ciphertext — see `CanonicalWaiverFields` in `waiver.record.ts`), so the
  hash is stable even across a future re-encryption or key rotation. This
  means the hash alone cannot be used to prove *what* medical information was
  declared, only that it was (`medicalPresent`) and that the non-medical
  fields are untampered.
- **Retention is a stored date, not an enforced deletion.** `retentionUntil`
  (`signedAt` + `WAIVER_RETENTION_YEARS`) is computed and stored at
  submission, but nothing in this codebase currently deletes or archives a
  waiver when that date passes — there is no scheduled job yet. A reviewer
  should confirm the actual Austrian/EU retention requirement for signed
  liability waivers and whether a deletion job is legally required or whether
  indefinite retention of an append-only legal record is acceptable.
- **Crypto-shredding, not row deletion, is the erasure mechanism.** A GDPR
  erasure request against `medical` nulls the ciphertext rather than deleting
  the waiver row — the row's non-medical fields (name, signature, timestamps,
  IP, record hash) are preserved permanently because they constitute the
  liability waiver itself, which the guide has an independent legal basis to
  retain. This is a deliberate interpretation of "erasure" as applying only to
  the health-data special category, not the whole record — a reviewer should
  confirm this split is correct for Article 17 purposes.
- **No signer email means no copy is ever sent to the signer.** The current
  frontend waiver form has no email field, so the signer leaves without a
  copy of what they signed unless the guide manually provides one. Whether
  that is acceptable, or whether an email field should be added to the form
  so `buildWaiverEmails()`'s already-built (and tested)
  `recipientEmail`/`pdf` path can be wired up, is a product decision outside
  this phase's scope — this README flags it so it isn't lost.
- **`MEDICAL_ENCRYPTION_KEY` has no built-in rotation procedure.** `medicalKeyId`
  is stored per row specifically to support rotation (decrypt old rows with
  the old key by id, re-encrypt with the new one), but no script to perform a
  bulk rotation exists yet — only single-row read/erase. A reviewer or
  operator should treat key rotation as a manual, audited, one-row-at-a-time
  operation for now.

## Mailpit

Mailpit is **not** required for the backend to start; `EMAIL_TRANSPORT=console`
(the default) just logs the rendered message instead of sending it.

```powershell
docker compose up -d        # start
# SMTP on localhost:1025, web inbox at http://localhost:8025
docker compose down         # stop
```

PostgreSQL and Mailpit are the services in
`docker-compose.yml`. With Mailpit running and `EMAIL_TRANSPORT=smtp` set, a
submitted form's emails appear at http://localhost:8025 - read or searched
through its web inbox or its `GET /api/v1/search?query=...` HTTP API, which
`test/lib/email/mailpit.integration.test.ts` uses to confirm real delivery
end-to-end. That one test is the only part of the suite that needs an actual
running Mailpit: it probes `localhost:1025` first and skips itself cleanly
when nothing answers, so the rest of the suite is unaffected either way.

## Admin portal — `/api/v1/admin/*`

Off unless `ADMIN_ENABLED` is true; while it is false none of this is
registered and every path below is an ordinary 404.

### Shape

Two sibling scopes under one prefix, so authorization is structural rather
than per-route:

```
/api/v1/admin                       cookies, its own error handler, no CORS
  |- auth/login, auth/logout, auth/session       reachable without a session
  \- everything else                             behind requireAdmin
```

`src/modules/admin/admin.routes.ts` registers both. It is deliberately **not**
wrapped in `fastify-plugin`: that would flatten the encapsulation and push the
`requireAdmin` hook onto the whole application, 401-ing the public forms.
`test/routes/admin/authorization.test.ts` reads the real route table back out
of Fastify and injects every admin path without a cookie, so a route added in
the wrong place fails the suite rather than shipping unprotected.

| Method | Path | Notes |
|---|---|---|
| `POST` | `/auth/login` | `{ username, password }` → `204` + session cookie |
| `POST` | `/auth/logout` | Revokes server-side and clears the cookie |
| `GET` | `/auth/session` | `{ username, expiresAt }` or `401` |
| `GET` | `/stats` | Counts, last-7-day counts, what needs attention, recent activity |
| `GET` | `/registrations`, `/feedback`, `/skill-assessments`, `/waivers` | Paginated lists |
| `GET` | `/registrations/:id`, `/feedback/:id`, `/skill-assessments/:id` | One record |
| `GET` | `/waivers/:id` | Metadata only — **audited** |
| `GET` | `/waivers/:id/pdf` | The signed PDF — **audited** |
| `GET` | `/audit` | The audit log itself, paginated |
| `GET` | `/content/stories`, `/content/expeditions`, `/content/journey-reports` | Editorial content lists |
| `GET` | `/content/{stories,expeditions,journey-reports}/:id` | One editorial record |
| `POST`, `PATCH` | `/content/{stories,expeditions,journey-reports}` and `/:id` | Create or update editorial content — **audited** |
| `PATCH` | `/content/{stories,expeditions,journey-reports}/:id/status` | Change publication status — **audited** |
| `DELETE` | `/content/{stories,expeditions,journey-reports}/:id` | Soft-archive editorial content — **audited** |
| `PATCH` | `/feedback/:id/published` | `{ published: boolean }` — **audited** |

### Content management

The portal includes Stories, Expeditions and Journey reports pages, with
bilingual fields, draft/published/archived status, JSON section/fact editors,
image upload (JPEG, PNG or WebP, up to 8 MB), and soft archival. Images are
stored under `CONTENT_UPLOAD_DIR` (default `backend/data/uploads`) using
server-generated filenames and are served from `/uploads/`. This directory
must be on persistent storage in production; uploaded files are not stored in
Postgres. These routes are inside the same `requireAdmin` scope as the other
admin APIs. Mutating requests use the portal's Origin and `X-Admin-Request`
checks, and write an audit entry.

Run `npm run db:migrate` and `npm run seed:content` from `backend/` to prepare
the database and import the initial content. Build the portal with
`npm run build:admin` from the repository root, then serve it through the
backend with `ADMIN_ENABLED=true`.

### Testimonial publishing

`PATCH /api/v1/admin/feedback/:id/published`

It fills in `feedback_submissions.published`, a column the schema has carried
from the start with nothing that writes it. The body is strict, so
`{ publish: true }` is refused rather than read as a default.

Two rules live here rather than in the UI, because this is the only place they
cannot be skipped:

- **Publishing requires `testimonial_consent`**, and is refused with `422`
  without it. **Unpublishing is always allowed**, consent or not — requiring
  consent to take something down would trap a row that somehow went live
  without it in a published state.
- **A redundant request changes nothing and writes no audit row.** It answers
  `200` with `changed: false`. Since `audit_log` forbids `DELETE`, a row per
  request would make a held-down toggle a permanent growth vector.

A real change writes one `publish_testimonial` or `unpublish_testimonial` row
naming the session it happened under. There is **no** waiver edit or delete,
here or anywhere: the append-only triggers would abort both, and an endpoint
that exists only to return a database error suggests the operation is merely
restricted rather than impossible.

### List queries

Every list accepts `page`, `pageSize` (1–100, a hard cap), `q`, `sort`, `dir`,
`from` and `to` (both `YYYY-MM-DD`, both bounds inclusive for the whole day).
`/registrations` adds `consent`; `/feedback` adds `rating`,
`testimonialConsent` and `published`; `/waivers` adds `medicalPresent`;
`/audit` adds `action`.

`sort` is the only query value that names a column, and it never reaches SQL
as text: it selects a Drizzle column from a per-table allowlist, or the
request is refused with the allowed names. Everything else goes through
Drizzle's parameterised operators, and `q` carries an explicit `ESCAPE` clause
so a search for `100%` means those characters.

### What never comes back

Two layers, in `src/modules/admin/admin.serializers.ts`:

1. **Projection.** Every query names its columns, so `pdf_bytes` and the
   encrypted `medical_*` columns are never read out of Postgres. This is not
   only tidiness — `pdf_bytes` is an in-row BLOB, so a hundred-row page built
   from a bare `select()` would pull a hundred signed PDFs into memory.
2. **Serializers.** Each one names every field it returns and builds a fresh
   object. A row is never spread, so adding a column to the schema cannot
   silently add it to a response.

The portal never decrypts. A waiver shows `medicalPresent` and nothing more;
reading the notes stays with `npm run waiver:read-medical`, which writes its
own audit row. `submission_ip` and `user_agent` are personal data and appear
in detail views only, never across the rows of a list.

### Auditing, and why lists write nothing

`audit_log` forbids `DELETE` **and** `UPDATE` (migration 0001), so anything
written at browsing rate grows the database permanently and cannot be pruned.
Lists therefore write no audit rows at all. The two genuinely privileged reads
— a waiver's detail and its PDF — write one row each, deduplicated per waiver,
per session, per day by a SELECT before the INSERT, which is the only
deduplication the schema leaves open.

Both are **side-effecting GETs**, which is safe only because `SameSite=Strict`
withholds the session cookie from anything another site initiated. Relaxing
that attribute would turn an `<img>` tag into a way to write undeletable rows
into this database, and the UI must not prefetch waiver details on hover for
the same reason.

### Cross-site protection

Four independent barriers, none of them load-bearing on its own:

- `SameSite=Strict` on the session cookie, which is also `HttpOnly` and, in
  production, `__Host-` prefixed (so the browser itself enforces Secure,
  `Path=/` and no `Domain`).
- An `Origin` check on every mutating route, compared against the configured
  `ADMIN_ORIGIN` — never against `request.headers.host`, which an attacker may
  control, or `request.protocol`, which depends on `TRUST_PROXY`. It fails
  closed when the header is absent.
- A required `X-Admin-Request: 1` header, which cannot be sent cross-origin
  without a preflight — and the global CORS policy does not list it, so that
  preflight fails.
- The admin scope strips `access-control-allow-origin` from its responses, so
  the public site's own allowed origin cannot read them either. This covers
  the served interface as well as the API, and — via a not-found handler of
  its own, encapsulated under the `/api/v1/admin` prefix — unrecognised paths
  too. Without that handler the root one in `src/app.ts` answered, from the
  root context, where the stripping hook does not run.

### Login hardening

- 5 attempts per IP per 15 minutes, counted both in the rate limiter and in
  `admin_login_attempts`, which survives the restart the in-memory limiter
  does not.
- A wrong username is verified against a decoy hash carrying the real hash's
  cost parameters, so response time does not reveal whether a username exists.
- Every rejection is the same flat `Invalid credentials.` with no field
  errors.
- A failed attempt writes **no** audit row; a lockout writes exactly one.
- A successful login revokes any session already live — one account, one
  active session.

### Serving the interface

The portal's own pages are served by **this** service, not by the static host
the public site uses. That is the whole reason the session cookie can be
`SameSite=Strict`: the pages and the API share an origin, so the admin fetches
are same-origin and CORS never enters into it.

The static host does carry a **redirect** at `/admin`, because an API
hostname is not something anyone wants to bookmark. It is a 302 to this
service's `/admin`, preserving the path, and it is the only thing about the
portal that lives over there — the pages themselves were deliberately removed
from that host's export (`npm run build:public` at the repository root).

**`ADMIN_ORIGIN` is still this service's origin, not the address the operator
typed.** The redirect lands the browser here before it issues a single API
call, so the frontend hostname never appears in an `Origin` header this
service sees. Setting `ADMIN_ORIGIN` to the public site's origin to "match
where people come from" is the obvious-looking change that 403s every
sign-in.

```
GET /admin          -> public/admin.html
GET /admin.txt      -> public/admin.txt          the route's RSC payload
GET /admin/*        -> a real file under public/admin/, else <path>.html
GET /_next/*        -> the build's shared assets
```

`src/modules/admin/admin.static.ts` registers these in their own encapsulated
scope. `@fastify/static` is registered there with `serve: false` — it supplies
`reply.sendFile` and nothing else, so every route under these prefixes is one
written here rather than one the plugin generated. `/admin` and `/admin/` both
serve the dashboard directly; neither redirects.

The `<path>` → `<path>.html` fallback is the export's own resolution order,
and it depends on `trailingSlash: false` in `next.config.ts` (pinned there
with a comment saying so). With it true the export writes
`admin/waivers/index.html` instead and every sub-route here 404s.

`ADMIN_STATIC_DIR` is resolved against **this package**, not `process.cwd()` —
the same reason `src/db/migrate.ts` resolves `drizzle/` that way. On Render
the start command is `cd backend && node dist/index.js`, while `tsx` runs from
the package root, so a cwd-relative path would work under exactly one of the
two. With `ADMIN_ENABLED=true` and nothing at that path the service refuses to
boot, rather than starting a portal whose every page is a 404.

### The headers these pages carry, and why they are not global

Helmet is registered app-wide with `contentSecurityPolicy: false` and the
comment "the API only ever returns JSON". These four routes are the exception,
so they set their own headers on their own scope:

| Header | Value | Why not global |
|---|---|---|
| `Content-Security-Policy` | see below | The public API returns JSON; a policy there protects nothing |
| `Cross-Origin-Resource-Policy` | `same-origin` | The global `cross-origin` is right for the public API and wrong for a portal |
| `X-Frame-Options` | `DENY` | Belt to `frame-ancestors`' braces |
| `X-Robots-Tag` | `noindex, nofollow` | Nothing else here is reachable by a crawler |

The policy is `default-src 'self'` with `connect-src 'self'`, `object-src
'none'`, `base-uri 'none'`, `frame-ancestors 'none'` and `form-action 'self'`.
`script-src` keeps `'unsafe-inline'`, and that is a real concession rather
than an oversight: Next's export bakes its bootstrap script into every page at
build time, and a nonce has to differ per response, so `enableCSPNonces`
cannot help a pre-rendered file. The rest of the policy is where the ground is
made back — an injected script has nowhere to load from and nowhere to send
what it reads.

Two more things these routes do differently:

- **They are exempt from the rate limit.** The global 100/15min is sized for
  someone filling in a contact form; one page load of a static export is
  20–40 requests. The failure would not be a slow portal — a 429 passes
  through `setErrorHandler`, so the browser would receive JSON error envelopes
  where it asked for JavaScript.
- **They log at `warn`.** Assets would otherwise roughly double this
  service's log volume.

### Paths

Every request path is checked before it becomes a filename, in this order:
NUL bytes, backslashes, a Windows drive letter, an absolute path, then any
`.`, `..` or dot-prefixed segment. What survives is resolved and confirmed to
still be inside the root — the check that cannot be argued with, kept even
though the first pass should have made it unreachable.

The value is **not** decoded a second time. Fastify's router has already
percent-decoded the wildcard parameter, so `%2e%2e%2f` arrives as `../` and is
caught; decoding again would turn `%252e%252e` into `..` *after* the checks
had passed, which is the bug the extra decode was meant to prevent.

### Deploying it

The live service runs on Render's **native Node runtime**, not
`backend/Dockerfile`. The Dockerfile says so in its own header; it is for
local and alternative hosting only.

The database is a **managed PostgreSQL instance**, not a file on the
service's disk. Point `DATABASE_URL` at its connection string (Render supplies
an internal one; prefer that over the external URL). Two consequences of the
move off SQLite are worth stating:

- The service no longer needs a persistent disk for the database. It still
  needs one for `CONTENT_UPLOAD_DIR`, where admin-uploaded content images are
  written — those are still files.
- `npm run db:migrate` must run as an explicit deploy step before the new
  version starts serving, exactly as before; migrations still do not run
  automatically in production. The database itself must already exist.

That is convenient here, because the native runtime checks the whole
repository out, so the admin bundle is produced by the service's own build
command with no image plumbing:

**The service's Root Directory is `backend`**, so every command runs in
`/opt/render/project/src/backend` — not at the repository root. The whole
repository is still checked out, so the frontend half of the build is reached
by climbing out of it:

```
Build command:  cd .. && npm ci && npm run build:admin && cd backend && npm ci && npm run build
Start command:  node dist/index.js
```

The leading `cd ..` is not decoration. Without it `npm run build:admin`
resolves against `backend/package.json`, which has no such script, and the
build fails with `Missing script: "build:admin"` after a successful
`npm ci` — which reads like the script is missing from the repository rather
than like the command is running one directory too deep.

For the same reason the start command carries no `cd backend`: it would
resolve to `backend/backend`. `npm start` is the same thing plus
`--env-file-if-exists=.env`, which is right locally and pointless on Render,
where the environment comes from the dashboard.

`node dist/index.js` has been run against a real build and serves the portal
with `ADMIN_STATIC_DIR` left at its default.

`backend/.node-version` pins the build to Node 24.18.0, and it is load-bearing
rather than tidiness. `package.json` here says `engines: ">=22"`, and because
Render reads the Root Directory's `package.json`, that unbounded range let it
install whatever was newest — Node 26.12.0 on the first attempt. The backend's
own `tsc` build is indifferent to that, but the `next build` this command now
runs is not: on Node 26 it died prerendering `/de/register` with
`TypeError: Cannot read properties of null (reading 'useContext')`, React's
dispatcher being null. The identical commit, clean-installed from the
lockfile, builds on Node 24. The pin removes the variable.

The frontend service is not pinned and currently builds on Render's default,
which is a latent instance of the same problem: the root `package.json`
carries no `engines` field at all. Adding `.node-version` at the repository
root would close that, at the cost of changing a service that works today.

Note that the admin interface is built from `src/` at the repository root
while this service's Root Directory is `backend/`. A change to the admin UI
alone therefore touches no file under `backend/`, so check that it still
triggers a backend redeploy — the bundle this service serves is produced by
*its* build, and a frontend-only deploy does not refresh it.

`npm run build:admin` (repository root) runs `next build` and then
`scripts/copy-admin.mjs`, which writes `backend/public/` — what
`ADMIN_STATIC_DIR` points at by default. `backend/public/` is a build
artefact and is gitignored; a clone has to run that command before
`ADMIN_ENABLED=true` will boot, which is deliberate.

The public static host builds with `npm ci && npm run build:public`, which
strips the admin pages from its own export and then proves they are gone;
`npm run check:public-export [dir]` is the check it ends on, and it refuses a
directory still carrying `admin.html`, `admin.txt` or `admin/`. Giving that
host an untouched `out/` publishes a second copy of the portal on an origin
with no session cookie and none of the headers above — and it shadows the
`/admin` redirect that host is supposed to serve.

No migration step is added: see the deployment notes on database persistence.

## Chat assistant — `POST /api/v1/chat`

The site's floating assistant. It answers questions about the expeditions,
preparation and gear from the website's own content, and nothing else.

It lives here rather than in the frontend because the frontend is a static
export (`output: "export"`), so it has no server runtime and could not hold an
API key.

### How the content reaches the model

There is **no vector database, no embeddings and no retrieval step.** The whole
site is about 3.3k tokens, so it is simply put in the system prompt.

1. **Build time.** `npm run build:knowledge` runs `scripts/build-knowledge.ts`,
   which imports the frontend's `src/data/*.ts` modules directly and
   concatenates them with the hand-written prose in `knowledge/site-copy.md`.
   It writes `src/modules/chat/knowledge.generated.ts`.
2. **Request time.** `systemPrompt.ts` joins the persona, the guardrails and
   that knowledge base into one byte-stable string, built once at module load.
3. **Generation.** The model answers from what is in front of it, calling
   `get_mountain_conditions` only for live weather — the one fact a build-time
   snapshot cannot hold.

**Re-run `npm run build:knowledge` whenever `src/data/*.ts` changes.**
`test/modules/chat/knowledge.test.ts` regenerates the file and fails if the
committed copy has drifted, so a stale knowledge base cannot reach production
silently. That drift is the failure this design exists to prevent: a site
saying one thing and the assistant saying another.

### Guardrails

`systemPrompt.ts` is not stylistic polish. The site publishes **no pricing at
all**, so an invented figure is a commercial problem; and an invented
conditions assessment is a safety one. The prompt therefore forbids quoting or
estimating any price, making any safety or avalanche judgement, assessing an
individual's readiness, and treating the placeholder journal and legal pages as
authority. `knowledge/site-copy.md` carries a matching "facts the site does not
state" block. Treat changes to either with the care of a change to the waiver
copy.

The weather tool returns observations only, never a danger rating, and always
appends the official bulletin link for that area — the same line the website
itself takes.

### Shape of the endpoint

Request body, validated with a `.strict()` Zod schema:

```json
{ "messages": [{ "role": "user", "content": "How long is Mont Blanc?" }] }
```

Caps are the cost control, since the client resends the whole conversation each
turn: **20 messages**, **1000 characters each**, **8000 total**, and the last
message must be the visitor's. Rate limit is 15 requests / 10 minutes per IP
(`CHAT_RATE_LIMIT`).

The response is **Server-Sent Events**: `delta` events carrying `{ text }`,
terminated by `done`. Because the status code is sent with the first byte, a
failure *during* the answer arrives as a terminal `error` event rather than an
HTTP error; a failure *before* the stream starts is a normal JSON error
envelope.

**Nothing is stored.** Visitor messages are personal data with no retention
policy behind them, so only aggregate telemetry — token counts, latency, model,
which tools ran — reaches the log. Persisting transcripts would be a separate
decision with privacy-policy consequences.

### Swapping provider

Everything OpenAI-wire-format-specific is confined to `src/modules/chat/llm.ts`
behind the `LlmClient` interface. Changing provider, or calling a vendor SDK
directly, is a change to that one file. It is also the test seam:
`buildApp({ llm })` substitutes a stub, so no test ever spends money.

## Environment variables

| Variable | Default | Notes |
| --- | --- | --- |
| `NODE_ENV` | `development` | `development` \| `test` \| `production` |
| `HOST` | `0.0.0.0` | Bind address |
| `PORT` | `4000` | 1–65535 |
| `LOG_LEVEL` | `info` | `fatal`…`trace`, or `silent` |
| `TRUST_PROXY` | `false` | Which upstream hops may set `X-Forwarded-For`. `false`, a list of range presets (`loopback`, `linklocal`, `uniquelocal`), or an IP/CIDR list. **`1` and `true` are rejected at boot** — see below |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:3000` | Comma-separated exact origins, no trailing slash |
| `DATABASE_URL` | `postgres://postgres:postgres@localhost:5432/norbert` | PostgreSQL connection URL (`postgres://` or `postgresql://`). The database must already exist. A leftover SQLite path is rejected at startup with a message saying so |
| `TEST_DATABASE_URL` | `postgres://postgres:postgres@localhost:5432/norbert_test` | Where `npm test` creates its throwaway schemas. Falls back to `DATABASE_URL` |
| `EMAIL_TRANSPORT` | `console` | `console` logs instead of sending; `disabled` is a silent no-op (no logging, no `MAIL_*` required); `smtp` sends for real. Both `console` and `disabled` are rejected at boot in production |
| `MAIL_HOST` | `localhost` | Mailpit in development |
| `MAIL_PORT` | `1025` | Mailpit SMTP |
| `MAIL_SECURE` | `false` | `true` for implicit TLS (port 465); `false` for STARTTLS (587) or Mailpit (1025) |
| `MAIL_USER` | *(unset)* | SMTP auth username. Omit both this and `MAIL_PASS` for Mailpit |
| `MAIL_PASS` | *(unset)* | SMTP auth password |
| `MAIL_CONNECTION_TIMEOUT_MS` | `10000` | Applied to connection, greeting and socket timeouts |
| `MAIL_FROM` | `Norbert Mountain Guide <no-reply@localhost>` | Envelope sender |
| `GUIDE_EMAIL` | `guide@localhost` | Where form notifications go, and the confirmation's `replyTo` |
| `MEDICAL_ENCRYPTION_KEY` | *(unset)* | **Required in production.** Base64 text decoding to exactly 32 bytes — generate with `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. Never committed; rotate by issuing a new key and bumping `MEDICAL_ENCRYPTION_KEY_ID` |
| `MEDICAL_ENCRYPTION_KEY_ID` | `v1` | Tag stored per-row alongside encrypted medical data, so old rows stay decryptable after a key rotation |
| `WAIVER_DOCUMENT_VERSION` | `waiver-2026-01` | Stamped on every waiver row and printed in the PDF; bump when the acknowledgement wording changes |
| `WAIVER_RETENTION_YEARS` | `7` | Stored as `retentionUntil` (`signedAt` + this many years) at submission — see "Waiver compliance notes" for what this does and does not enforce |
| `CHAT_ENABLED` | `false` | Master switch for the site assistant. While `false`, `POST /api/v1/chat` answers `503 SERVICE_UNAVAILABLE` and no provider is ever called |
| `OPENROUTER_API_KEY` | *(unset)* | **Required in production when `CHAT_ENABLED` is true.** Create one at <https://openrouter.ai/keys> |
| `OPENROUTER_BASE_URL` | `https://openrouter.ai/api/v1` | Override to point at a different OpenAI-compatible gateway |
| `OPENROUTER_MODEL` | `anthropic/claude-haiku-5.5` | Any slug from <https://openrouter.ai/api/v1/models> |
| `CHAT_SITE_URL` | *(unset)* | Optional. Sent as `HTTP-Referer` for attribution on the OpenRouter dashboard |
| `CHAT_SITE_NAME` | `Norbert Mountain Guide` | Sent as `X-Title` for the same reason |
| `CHAT_MAX_OUTPUT_TOKENS` | `800` | Hard ceiling per answer. The backstop on cost if the model ignores its brevity instruction |
| `ADMIN_ENABLED` | `false` | Master switch for the admin portal. While `false`, nothing admin-related is registered: no login route, no `/admin` pages, no session cookie |
| `ADMIN_USERNAME` | `admin` | Not a secret. The credential's strength lives entirely in the password |
| `ADMIN_PASSWORD_HASH` | *(unset)* | **Required whenever `ADMIN_ENABLED` is true, in every environment.** Generate with `npm run admin:hash-password`. Its *format* is validated in every environment, so a truncated paste fails at boot rather than on the first login. Rotating it invalidates every signed-in session immediately |
| `ADMIN_ORIGIN` | *(unset)* | **Required whenever `ADMIN_ENABLED` is true, in every environment** (locally that is usually `http://localhost:4000`). The bare origin the portal is served from, e.g. `https://api.example.at`. Mutating admin requests compare the `Origin` header against it and fail closed when it is missing |
| `ADMIN_SESSION_TTL_MINUTES` | `720` | Absolute session lifetime. Activity never extends it |
| `ADMIN_SESSION_IDLE_MINUTES` | `60` | Idle timeout, refreshed on each request within the absolute lifetime. Rejected at boot if it exceeds the lifetime, since it could then never fire |
| `ADMIN_STATIC_DIR` | `public` | Where the built admin SPA lives, resolved against this package's own location rather than `process.cwd()` |

Configuration is validated with Zod at startup. An invalid value aborts the
process with a readable report and exit code 1 rather than failing later:

```
Invalid environment configuration:
  - PORT: Too big: expected number to be <=65535
```

In production the app additionally refuses to start if
`CORS_ALLOWED_ORIGINS` is empty or points at localhost, if `EMAIL_TRANSPORT`
is still `console` or `disabled` (neither ever actually sends anything), if
`MAIL_HOST`, `MAIL_FROM` or `GUIDE_EMAIL` are still their local-development
defaults, if `MEDICAL_ENCRYPTION_KEY` is unset — a production boot with no
waiver encryption key is refused outright rather than left to fail on the first
submission — or if `CHAT_ENABLED` is true with no `OPENROUTER_API_KEY`.

`ADMIN_PASSWORD_HASH` and `ADMIN_ORIGIN` are required whenever `ADMIN_ENABLED`
is true, in **every** environment — without them the portal boots and then
fails every sign-in attempt with an unexplained 401 or 403. In production it
additionally refuses a `TRUST_PROXY` of `false`: behind a proxy every request
would share one `request.ip`, making the login throttle a single global bucket
rather than a per-client one.

### Admin password

`ADMIN_PASSWORD_HASH` holds a scrypt hash in the self-describing format
`scrypt$N$r$p$saltBase64$hashBase64`, so the cost parameters travel with the
hash and an old value keeps verifying after the defaults change. Generate one
with:

```powershell
npm run admin:hash-password
```

The script reads the password from **stdin**, never from an argument — a
password passed on the command line lands in shell history, in `ps` output and
in any process listing, all of which outlive the terminal session. It prints
the `ADMIN_PASSWORD_HASH=…` line on stdout and everything else on stderr, so
piping it somewhere captures only the value.

Two things the hashing deliberately does, both in `src/lib/adminPassword.ts`:
it uses the **async** `scrypt` only (the login route is reachable without a
credential, and a synchronous derivation would hand anyone a CPU-exhaustion
lever over the single event loop the public forms, the waiver route and the
chat endpoint all share), and it passes an **explicit `maxmem`** (Node defaults
it to 32 MiB and scrypt needs `128 · N · r` bytes, so `N=32768, r=8` needs
exactly 32 MiB and would otherwise throw at the moment someone tries to log in).

Rotating the value logs everyone out: each session stores a fingerprint of the
hash it was created under, and a request whose fingerprint no longer matches is
rejected. No restart or cleanup step is needed.

### `TRUST_PROXY`

This matters more than it looks. `request.ip` is what the rate limiter buckets
on and what waiver records stamp onto a legally material, immutable field, and
`TRUST_PROXY` is what decides it. Leaving it `false` *behind* a proxy records
the proxy's address for everyone — which also collapses every per-IP rate limit
into a single shared bucket.

It is **not** a boolean. Two spellings that look reasonable are both wrong, so
each is rejected at boot with its own message rather than quietly misbehaving:

| Value | Result |
| --- | --- |
| `false` | No proxy trusted. `request.ip` is the socket peer. The default. |
| `loopback, linklocal, uniquelocal` | Trust any number of private/loopback/link-local hops and stop at the first publicly routable address. The usual setting behind a managed platform. |
| `10.0.0.0/8, 192.168.1.1` | An explicit IP/CIDR allowlist. |
| `1` *(or any number)* | **Rejected.** Reads as "trust one hop", but Fastify maps a numeric `trustProxy` to a function returning false for every hop (`getTrustProxyFn` in `fastify/lib/request.js`: *"Hop-count-only trust cannot validate the immediate peer. Fail closed"*), so it would silently behave exactly like `false`. |
| `true` | **Rejected.** Trusts every hop, so `request.ip` becomes the leftmost `X-Forwarded-For` entry — a value the client supplies. Anyone could then choose their own rate-limit bucket and their own `submission_ip`. |

Why a range list is the right shape: the nearest proxy appends the caller's
address, so the first publicly routable entry in the chain *is* the real
client. Stopping there means nothing a client puts in the header can displace
it, and — unlike a fixed hop count — it keeps working if the platform adds or
removes an internal hop.

`test/lib/trustProxy.test.ts` pins this behaviour against the real Fastify
version, including the spoofing attempts each rejected value would allow.
Note what those tests do **not** prove: they forge headers locally, so they
establish the Fastify/`proxy-addr` contract, **not** what any particular hosting
provider actually puts in `X-Forwarded-For`. Confirm that separately against the
deployment before relying on `request.ip` being a specific client.

## What is already wired up

- `buildApp()` factory in `src/app.ts`, separate from the listener in `src/index.ts`
- Helmet security headers
- Exact-origin CORS allowlist, `credentials: false`
- Global rate limit: 100 requests per 15 minutes per IP
- 32 KB request body limit (`413 PAYLOAD_TOO_LARGE`)
- Structured Pino logging with a request id, honouring an inbound `x-request-id`
- Request bodies are never serialized into logs, and `medical` is redacted
  everywhere — that field carries the waiver's special-category health data,
  and this keeps it out of the log stream by construction
- Graceful SIGINT/SIGTERM shutdown with a 10s force-exit backstop
- PostgreSQL via a `pg` connection pool (10 connections); foreign keys, which SQLite needed a pragma to enforce, are always enforced
- Append-only `waivers` and `audit_log` tables, enforced by database triggers
- An email transport (`app.email`), built once at boot from `EMAIL_TRANSPORT`
  and closed on shutdown alongside the database
- Four live form endpoints (`registrations`, `feedback`, `skill-assessments`,
  `waivers`): validate, spam-check, persist, email, and respond — see "Form
  endpoints" and "Waiver endpoint" above
- Medical data (AES-256-GCM, AAD-bound to its own row), a signed PDF per
  waiver, and two audited operator CLIs for decryption and crypto-shredding —
  see "Waiver endpoint" above

**Windows caveat:** Windows does not deliver POSIX signals, so `Ctrl+C` /
`taskkill` terminates the process without running the shutdown handler. The
handler is exercised normally under Linux and Docker.

## Layout

```
src/
  index.ts          entry point + graceful shutdown
  app.ts            buildApp() factory
  config/env.ts     Zod-validated configuration
  db/
    client.ts       connection, pragmas, data-dir creation
    schema.ts       the five tables
    migrate.ts      migration runner (library + `npm run db:migrate`)
  plugins/          (empty — Phase 2's cross-cutting plugins live inline in app.ts for now)
  modules/
    registration/registration.schema.ts, registration.routes.ts
    feedback/feedback.schema.ts, feedback.routes.ts
    skillAssessment/skillAssessment.schema.ts, skillAssessment.routes.ts
    waiver/
      waiver.schema.ts   wire schema + domain mapper + business-rule validation
      waiver.record.ts   canonical-JSON + SHA-256 record hash (medical text never included)
      waiver.pdf.ts      PDFKit-rendered signed copy (medical text never printed)
      waiver.service.ts  createWaiverRecord() (the single-insert sequence), decryptWaiverMedical()
      waiver.routes.ts   POST /api/v1/waivers
  lib/
    normalize.ts         checkbox handling, indexed-field collection, text/email/date helpers
    formOptions.ts       enum option lists mirrored from the frontend
    honeypot.ts          spam signals (honeypot field + submission-timing check)
    errors.ts            AppError, the error envelope, Zod-issue -> wire-field-name mapping
    logging.ts           redacts sensitive fields before an ad-hoc log call
    rateLimits.ts        per-form rate-limit configs
    submissionHelpers.ts user-agent extraction, email-failure summary, success envelope
    crypto.ts            AES-256-GCM encrypt/decrypt, AAD-bound to a row id
    auditLog.ts          recordAuditLogEntry() — writes to the append-only audit_log table
    email/
      types.ts          EmailMessage, EmailTransport, EmailLogger
      layout.ts         shared HTML wrapper, escaping, text/html row helpers
      index.ts          createEmailTransport() factory, sendTransactionalEmails()
      transports/
        console.ts      logs instead of sending — default, and always used in tests
        smtp.ts         Nodemailer, points at Mailpit or a real provider
      templates/
        registration.ts, feedback.ts, skillAssessment.ts, waiver.ts
  scripts/
    cliArgs.ts                parses/validates waiver CLI args (requires --actor, --reason)
    read-waiver-medical.ts    audited decrypt — never imported from the HTTP request path
    erase-waiver-medical.ts   crypto-shredding — nulls medical_* columns, never legally material ones
drizzle/
  0000_init.sql               generated from schema.ts
  0001_waiver_append_only.sql hand-written immutability triggers
test/
  health.test.ts
  db.test.ts
  security.test.ts         CORS, body-limit, per-form rate limits, medical-data-never-logged
  lib/                     unit tests for each src/lib module, including lib/email/ and crypto.ts
  schemas/                 unit tests for each form's wire schema + domain mapping
  modules/waiver/          waiver.record.test.ts, waiver.pdf.test.ts, waiver.service.test.ts
  routes/                  integration tests for all four live POST endpoints
    waiver.test.ts         persistence, business rules, immutability, PDF consistency, rate limiting
    waiver.logging.test.ts proves medical text never reaches the log stream on the real route
  helpers/
    buildTestApp.ts       a real app wired to an in-memory DB and a fake email transport
    fakeEmailTransport.ts records sent messages; can be told to fail for a given recipient
    pdfText.ts            extracts text from a rendered PDF buffer for assertions
```

Empty directories are placeholders so later phases slot in without
restructuring.

## Roadmap

| Phase | Scope |
| --- | --- |
| 0 | Scaffolding, config, health endpoints |
| 1 | Database schema and migrations (SQLite originally; PostgreSQL since the database migration) |
| 2 | Shared plugins and validation helpers |
| 3 | Email transports and templates |
| 4 | Registration, feedback and skill-assessment endpoints |
| 5 | Waiver endpoint: encryption at rest, immutable records, PDF ← **you are here** |
| 6 | Ops: retention job, runbook |
| 7 | Frontend API wiring |
