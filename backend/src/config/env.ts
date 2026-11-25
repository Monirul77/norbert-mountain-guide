/*
 * Validated environment configuration.
 *
 * Every value the app reads from the environment is declared here and parsed
 * once at startup. Anything invalid fails fast with a readable report rather
 * than surfacing as a confusing runtime error later.
 */
import { isIP } from "node:net";

import { z } from "zod";

import { isAdminPasswordHash, parseAdminPasswordHash } from "../lib/adminPassword.js";

/** Accepts the usual truthy/falsy spellings people put in a .env file. */
const booleanish = z
  .enum(["true", "false", "1", "0", "yes", "no"])
  .transform((v) => v === "true" || v === "1" || v === "yes");

/**
 * `proxy-addr`'s built-in range presets, which are what `TRUST_PROXY` should
 * normally be set to. They name address *ranges*, not a number of hops.
 */
const PROXY_RANGE_PRESETS = ["loopback", "linklocal", "uniquelocal"] as const;

const TRUST_PROXY_GUIDANCE =
  'use "false", one or more of the range presets ' +
  `(${PROXY_RANGE_PRESETS.join(", ")}), or an explicit IP/CIDR list — ` +
  'behind a managed platform the usual value is "loopback, linklocal, uniquelocal"';

/** True for a bare IP address or a CIDR block, v4 or v6. */
function isIpOrCidr(value: string): boolean {
  const slash = value.indexOf("/");
  const address = slash === -1 ? value : value.slice(0, slash);
  const prefix = slash === -1 ? undefined : value.slice(slash + 1);

  const family = isIP(address);
  if (family === 0) return false;
  if (prefix === undefined) return true;
  if (!/^\d{1,3}$/.test(prefix)) return false;
  return Number(prefix) <= (family === 4 ? 32 : 128);
}

const port = z.coerce.number().int().min(1).max(65535);

/** True when `value` base64-decodes to exactly 32 bytes (AES-256's key length). */
function isValidAes256Key(value: string): boolean {
  try {
    return Buffer.from(value, "base64").length === 32;
  } catch {
    return false;
  }
}

/**
 * Comma-separated exact origins, e.g. "http://localhost:3000,https://example.at".
 * The default is applied to the raw string so it flows through the same
 * validation as a supplied value.
 */
const originList = z
  .string()
  .default("http://localhost:3000")
  .transform((raw, ctx) => {
    const origins = raw
      .split(",")
      .map((o) => o.trim())
      .filter(Boolean);

    for (const origin of origins) {
      try {
        const url = new URL(origin);
        if (url.origin !== origin) {
          ctx.addIssue({
            code: "custom",
            message: `"${origin}" must be a bare origin with no path or trailing slash (e.g. ${url.origin})`,
          });
        }
      } catch {
        ctx.addIssue({ code: "custom", message: `"${origin}" is not a valid origin URL` });
      }
    }

    return origins;
  });

/**
 * Which upstream hops may be trusted to have set `X-Forwarded-For`.
 *
 * This is not a boolean any more, and deliberately so. Two spellings that look
 * reasonable are both wrong, so each is rejected at boot with its own message
 * rather than quietly misbehaving:
 *
 *   TRUST_PROXY=1     Reads like "trust one hop". Fastify maps a *numeric*
 *                     trustProxy to a function that returns false for every
 *                     hop (see getTrustProxyFn in fastify/lib/request.js:
 *                     "Hop-count-only trust cannot validate the immediate
 *                     peer. Fail closed"), so it behaves exactly like `false`
 *                     while looking like it does something.
 *   TRUST_PROXY=true  Trusts every hop, so `request.ip` becomes the leftmost
 *                     X-Forwarded-For entry — a value the client supplies.
 *                     Anyone can then pick their own rate-limit bucket and
 *                     their own `waivers.submission_ip`.
 *
 * The useful setting is a list of address *ranges*: trust any number of
 * private/loopback/link-local hops and stop at the first publicly routable
 * address. Because the nearest proxy appends the caller's address, that first
 * public address is the real client, and nothing a client puts in the header
 * can displace it.
 *
 * Returns `false` or the normalized list, both of which Fastify accepts as-is.
 */
const trustProxy = z
  .string()
  .default("false")
  .transform((raw, ctx): false | string => {
    const value = raw.trim();
    const lowered = value.toLowerCase();

    if (value === "" || lowered === "false" || lowered === "no") return false;

    if (/^\d+$/.test(value)) {
      ctx.addIssue({
        code: "custom",
        message:
          `"${value}" looks like a hop count, but Fastify treats a numeric value as ` +
          `"trust nothing" — it would silently behave exactly like false. Instead, ${TRUST_PROXY_GUIDANCE}`,
      });
      return false;
    }

    if (lowered === "true" || lowered === "yes") {
      ctx.addIssue({
        code: "custom",
        message:
          `"${value}" trusts every hop, which lets any client set its own X-Forwarded-For ` +
          `and choose the IP this service records and rate-limits on. Instead, ${TRUST_PROXY_GUIDANCE}`,
      });
      return false;
    }

    const entries = value
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean);

    for (const entry of entries) {
      const isPreset = (PROXY_RANGE_PRESETS as readonly string[]).includes(entry.toLowerCase());
      if (!isPreset && !isIpOrCidr(entry)) {
        ctx.addIssue({
          code: "custom",
          message:
            `"${entry}" is neither a range preset (${PROXY_RANGE_PRESETS.join(", ")}) ` +
            "nor a valid IP address or CIDR block",
        });
      }
    }

    return entries.join(", ");
  });

/** A single bare origin: scheme + host + port, no path and no trailing slash. */
const bareOrigin = z.string().refine(
  (value) => {
    try {
      return new URL(value).origin === value;
    } catch {
      return false;
    }
  },
  { message: "must be a bare origin with no path or trailing slash (e.g. https://example.at)" },
);

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  HOST: z.string().min(1).default("0.0.0.0"),
  PORT: port.default(4000),
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
    .default("info"),

  // Which upstream hops may set X-Forwarded-For. See the `trustProxy` schema
  // above: this governs `request.ip`, which the rate limiter buckets on and
  // which waiver rows stamp into a legally material, immutable column.
  TRUST_PROXY: trustProxy,

  CORS_ALLOWED_ORIGINS: originList,

  // PostgreSQL connection URL. Validated for shape here; the pool is opened
  // lazily in src/db/client.ts, so a wrong host shows up on the first query
  // (and on /readyz) rather than at boot.
  DATABASE_URL: z
    .string()
    .min(1)
    .default("postgres://postgres:postgres@localhost:5432/norbert"),

  // Email. "console" logs the rendered message instead of sending — the
  // default everywhere except a real deployment, and always in tests.
  // "disabled" is a stricter no-op than "console": it never logs the message
  // either, never requires MAIL_* credentials, and is meant for a
  // development phase where even console-visible fake sends are unwanted —
  // see src/lib/email/transports/disabled.ts.
  EMAIL_TRANSPORT: z.enum(["console", "smtp", "disabled"]).default("console"),
  MAIL_HOST: z.string().min(1).default("localhost"),
  MAIL_PORT: port.default(1025),
  // 587 (STARTTLS) is Mailpit's and most providers' default; true is for 465
  // (implicit TLS).
  MAIL_SECURE: booleanish.default(false),
  // Both optional: Mailpit accepts unauthenticated connections. A real
  // provider will need both set.
  MAIL_USER: z.string().optional(),
  MAIL_PASS: z.string().optional(),
  MAIL_CONNECTION_TIMEOUT_MS: z.coerce.number().int().positive().default(10_000),
  MAIL_FROM: z.string().min(1).default("Norbert Mountain Guide <no-reply@localhost>"),
  GUIDE_EMAIL: z.email().default("guide@localhost"),

  // Waiver (Phase 5). No default for the key itself — per the compliance
  // design, it must never be silently auto-generated: that would make a
  // restart quietly re-key encryption with nothing to migrate old rows from.
  // It is optional at the schema level (so every pre-existing test that never
  // touches a waiver keeps working unmodified) but required in production,
  // and validated here whenever it IS supplied, so a mistyped key fails at
  // boot rather than on a signer's first submission.
  MEDICAL_ENCRYPTION_KEY: z
    .string()
    .optional()
    .refine((v) => v === undefined || isValidAes256Key(v), {
      message: "must be base64 text that decodes to exactly 32 bytes",
    }),
  // Stored per-row so a future key rotation can tell which key encrypted
  // which row, without needing to re-encrypt history immediately.
  MEDICAL_ENCRYPTION_KEY_ID: z.string().min(1).default("v1"),
  WAIVER_DOCUMENT_VERSION: z.string().min(1).default("waiver-2026-01"),
  // How long a signed waiver's legally material fields are retained before
  // Phase 6's retention job may anonymize the row. This is a product/legal
  // decision, not an engineering one — see the README's compliance notes.
  WAIVER_RETENTION_YEARS: z.coerce.number().int().positive().default(7),

  // Chat assistant. Off by default so a deployment that has not configured a
  // provider stays inert — the route is still registered, but answers 503
  // rather than failing per request with an upstream auth error.
  CHAT_ENABLED: booleanish.default(false),
  // No default: a key must be supplied deliberately. Validated below whenever
  // chat is enabled, so a missing key fails at boot rather than on a visitor's
  // first question.
  OPENROUTER_API_KEY: z.string().min(1).optional(),
  OPENROUTER_BASE_URL: z.url().default("https://openrouter.ai/api/v1"),
  // Any slug from https://openrouter.ai/api/v1/models. The default is a small,
  // fast model — the knowledge base is ~3.3k tokens and the task is grounded
  // lookup, not reasoning, so a larger model buys little here.
  OPENROUTER_MODEL: z.string().min(1).default("anthropic/claude-haiku-5.5"),
  // Optional attribution headers OpenRouter shows on its dashboard.
  CHAT_SITE_URL: z.string().min(1).optional(),
  CHAT_SITE_NAME: z.string().min(1).default("Norbert Mountain Guide"),
  // Hard ceiling on every completion. The assistant is instructed to answer in
  // 2-4 sentences; this is the backstop that caps the bill if it ignores that.
  CHAT_MAX_OUTPUT_TOKENS: z.coerce.number().int().positive().max(4096).default(800),

  // Admin portal. Off by default, following CHAT_ENABLED's master-switch
  // pattern: while false nothing admin-related registers at all, so a
  // deployment that has not configured a password cannot accidentally expose
  // a login form, and the existing test suite builds an app unchanged.
  ADMIN_ENABLED: booleanish.default(false),
  // Not a secret. Nothing may ever depend on its secrecy — it is one half of
  // a credential whose strength lives entirely in ADMIN_PASSWORD_HASH.
  ADMIN_USERNAME: z.string().min(1).default("admin"),
  // Produced by `npm run admin:hash-password`. Optional at the schema level
  // so every existing test keeps parsing an env without it, required in
  // production below — but its FORMAT is checked unconditionally whenever a
  // value is supplied, so a truncated paste fails at boot rather than on the
  // operator's first login. (MEDICAL_ENCRYPTION_KEY above takes the same
  // shape, for the same reason.)
  ADMIN_PASSWORD_HASH: z
    .string()
    .optional()
    .refine((v) => v === undefined || isAdminPasswordHash(v), {
      message:
        'must be a scrypt hash from `npm run admin:hash-password` ("scrypt$N$r$p$salt$hash")',
    }),
  // The origin the portal is served from, compared against the Origin header
  // on every mutating admin request. Deliberately an explicit configured
  // value rather than something derived from `request.headers.host`, which an
  // attacker may control, or from `request.protocol`, which depends on
  // TRUST_PROXY.
  ADMIN_ORIGIN: bareOrigin.optional(),
  // Absolute session lifetime. Never extended by activity.
  ADMIN_SESSION_TTL_MINUTES: z.coerce.number().int().positive().default(720),
  // Idle timeout, refreshed on each request within the absolute lifetime.
  ADMIN_SESSION_IDLE_MINUTES: z.coerce.number().int().positive().default(60),
  // Where the built admin SPA lives. Relative values are resolved against
  // this package's own location, not process.cwd() — the start command's
  // working directory varies between `tsx src/` and `node dist/`.
  ADMIN_STATIC_DIR: z.string().min(1).default("public"),
  // Uploaded editorial images must live on persistent storage in production.
  CONTENT_UPLOAD_DIR: z.string().min(1).default("data/uploads"),
});

export type Env = z.infer<typeof envSchema>;

export function parseEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = envSchema.safeParse(source);

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `  - ${issue.path.join(".") || "(root)"}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid environment configuration:\n${details}`);
  }

  const env = result.data;

  // An idle window longer than the absolute lifetime can never expire a
  // session on its own, so the setting reads as protection that isn't there.
  if (env.ADMIN_SESSION_IDLE_MINUTES > env.ADMIN_SESSION_TTL_MINUTES) {
    throw new Error(
      "Invalid environment configuration:\n" +
        `  - ADMIN_SESSION_IDLE_MINUTES (${env.ADMIN_SESSION_IDLE_MINUTES}) must not exceed ` +
        `ADMIN_SESSION_TTL_MINUTES (${env.ADMIN_SESSION_TTL_MINUTES}); as written the idle timeout never fires`,
    );
  }

  // Proves the configured cost parameters can actually be used by this
  // process before anything depends on them. parseAdminPasswordHash refuses
  // parameters that would ask for an unreasonable amount of memory, which
  // the format refine above has already run — this keeps the two in step if
  // either changes.
  if (env.ADMIN_PASSWORD_HASH) {
    parseAdminPasswordHash(env.ADMIN_PASSWORD_HASH);
  }

  // Checked in EVERY environment, not just production: with the portal
  // switched on but either of these missing, login is impossible — the first
  // fails password verification outright and the second makes the CSRF check
  // fail closed on every request. Both would surface as an unexplained 401 or
  // 403 at the worst moment; here they surface at boot with a reason.
  if (env.ADMIN_ENABLED) {
    const adminProblems: string[] = [];
    if (!env.ADMIN_PASSWORD_HASH) {
      adminProblems.push(
        "  - ADMIN_PASSWORD_HASH: required when ADMIN_ENABLED is true — run `npm run admin:hash-password`",
      );
    }
    if (!env.ADMIN_ORIGIN) {
      adminProblems.push(
        "  - ADMIN_ORIGIN: required when ADMIN_ENABLED is true — the CSRF check compares against it and fails closed without it",
      );
    }
    if (adminProblems.length > 0) {
      throw new Error(`Invalid environment configuration:\n${adminProblems.join("\n")}`);
    }
  }

  if (env.NODE_ENV === "production") {
    const problems: string[] = [];
    if (env.CORS_ALLOWED_ORIGINS.length === 0) {
      problems.push("  - CORS_ALLOWED_ORIGINS: must list at least one origin in production");
    }
    if (env.CORS_ALLOWED_ORIGINS.some((o) => o.startsWith("http://localhost"))) {
      problems.push("  - CORS_ALLOWED_ORIGINS: localhost is not a valid production origin");
    }
    if (env.EMAIL_TRANSPORT === "console" || env.EMAIL_TRANSPORT === "disabled") {
      problems.push(
        `  - EMAIL_TRANSPORT: "${env.EMAIL_TRANSPORT}" never sends any email (it only ${env.EMAIL_TRANSPORT === "console" ? "logs" : "no-ops"}); set it to "smtp" in production`,
      );
    }
    if (env.MAIL_HOST === "localhost") {
      problems.push("  - MAIL_HOST: still the local default; point it at a real mail server");
    }
    if (env.MAIL_FROM.includes("@localhost")) {
      problems.push("  - MAIL_FROM: still the local default; set a deliverable sender address");
    }
    if (env.GUIDE_EMAIL.endsWith("@localhost")) {
      problems.push("  - GUIDE_EMAIL: still the local default; set the guide's real address");
    }
    if (!env.MEDICAL_ENCRYPTION_KEY) {
      problems.push(
        "  - MEDICAL_ENCRYPTION_KEY: required in production — the waiver route cannot encrypt medical data without it",
      );
    }
    if (env.CHAT_ENABLED && !env.OPENROUTER_API_KEY) {
      problems.push(
        "  - OPENROUTER_API_KEY: required when CHAT_ENABLED is true — the chat route cannot reach a model without it",
      );
    }
    // ADMIN_PASSWORD_HASH and ADMIN_ORIGIN are already required above, in
    // every environment. This one is production-only: a developer running
    // locally has no proxy in front of them and should not be asked to
    // pretend otherwise.
    if (env.ADMIN_ENABLED) {
      if (env.TRUST_PROXY === false) {
        problems.push(
          "  - TRUST_PROXY: must not be false when ADMIN_ENABLED is true — behind a proxy every request shares one `request.ip`, so the login throttle would be a single global bucket rather than per-client",
        );
      }
    }
    if (problems.length > 0) {
      throw new Error(`Invalid production environment configuration:\n${problems.join("\n")}`);
    }
  }

  return env;
}

/** Lazily parsed so importing this module never throws during tests. */
let cached: Env | undefined;

export function getEnv(): Env {
  cached ??= parseEnv();
  return cached;
}
