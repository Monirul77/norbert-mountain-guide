/*
 * Validated environment configuration.
 *
 * Every value the app reads from the environment is declared here and parsed
 * once at startup. Anything invalid fails fast with a readable report rather
 * than surfacing as a confusing runtime error later.
 */
import { z } from "zod";

/** Accepts the usual truthy/falsy spellings people put in a .env file. */
const booleanish = z
  .enum(["true", "false", "1", "0", "yes", "no"])
  .transform((v) => v === "true" || v === "1" || v === "yes");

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

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  HOST: z.string().min(1).default("0.0.0.0"),
  PORT: port.default(4000),
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
    .default("info"),

  // Set to true only when running behind a reverse proxy you control. It makes
  // Fastify trust X-Forwarded-For, which later phases rely on for the waiver's
  // IP stamp — trusting it when there is no proxy would let clients spoof it.
  TRUST_PROXY: booleanish.default(false),

  CORS_ALLOWED_ORIGINS: originList,

  // SQLite. Phase 1 opens this file; Phase 0 only validates that it is set.
  DATABASE_URL: z.string().min(1).default("file:./data/norbert.sqlite"),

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
