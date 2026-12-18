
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
 * normally be set to. They name address ranges, not a number of hops.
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
 * reasonable are both wrong, so each is rejected at boot with its own message.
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

  // Which upstream hops may set X-Forwarded-For.
  TRUST_PROXY: trustProxy,

  CORS_ALLOWED_ORIGINS: originList,

  // PostgreSQL connection URL.
  DATABASE_URL: z
    .string()
    .min(1)
    .default("postgres://postgres:postgres@localhost:5432/norbert"),

  // Email transport configuration.
  EMAIL_TRANSPORT: z.enum(["console", "smtp", "disabled", "graph"]).default("console"),

  // SMTP settings (used for local testing or SMTP deployments).
  MAIL_HOST: z.string().min(1).default("localhost"),
  MAIL_PORT: port.default(1025),
  MAIL_SECURE: booleanish.default(false),
  MAIL_USER: z.string().optional(),
  MAIL_PASS: z.string().optional(),
  MAIL_CONNECTION_TIMEOUT_MS: z.coerce.number().int().positive().default(10_000),
  MAIL_FROM: z.string().min(1).default("Norbert Mountain Guide <no-reply@localhost>"),
  GUIDE_EMAIL: z.email().default("guide@localhost"),

  // Microsoft Graph settings.
  MS_GRAPH_TENANT_ID: z.string().default(""),
  MS_GRAPH_CLIENT_ID: z.string().default(""),
  MS_GRAPH_CLIENT_SECRET: z.string().default(""),
  MS_GRAPH_SENDER: z.string().default(""),

  // Waiver (Phase 5).
  MEDICAL_ENCRYPTION_KEY: z
    .string()
    .optional()
    .refine((v) => v === undefined || isValidAes256Key(v), {
      message: "must be base64 text that decodes to exactly 32 bytes",
    }),
  MEDICAL_ENCRYPTION_KEY_ID: z.string().min(1).default("v1"),
  WAIVER_DOCUMENT_VERSION: z.string().min(1).default("waiver-2026-01"),
  WAIVER_RETENTION_YEARS: z.coerce.number().int().positive().default(7),

  // Chat assistant.
  CHAT_ENABLED: booleanish.default(false),
  OPENROUTER_API_KEY: z.string().min(1).optional(),
  OPENROUTER_BASE_URL: z.url().default("https://openrouter.ai/api/v1"),
  OPENROUTER_MODEL: z.string().min(1).default("anthropic/claude-haiku-5.5"),
  CHAT_SITE_URL: z.string().min(1).optional(),
  CHAT_SITE_NAME: z.string().min(1).default("Norbert Mountain Guide"),
  CHAT_MAX_OUTPUT_TOKENS: z.coerce.number().int().positive().max(4096).default(800),

  // Admin portal.
  ADMIN_ENABLED: booleanish.default(false),
  ADMIN_USERNAME: z.string().min(1).default("admin"),
  ADMIN_PASSWORD_HASH: z
    .string()
    .optional()
    .refine((v) => v === undefined || isAdminPasswordHash(v), {
      message:
        'must be a scrypt hash from `npm run admin:hash-password` ("scrypt$N$r$p$salt$hash")',
    }),
  ADMIN_ORIGIN: bareOrigin.optional(),
  ADMIN_SESSION_TTL_MINUTES: z.coerce.number().int().positive().default(720),
  ADMIN_SESSION_IDLE_MINUTES: z.coerce.number().int().positive().default(60),
  ADMIN_STATIC_DIR: z.string().min(1).default("public"),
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

  if (env.ADMIN_SESSION_IDLE_MINUTES > env.ADMIN_SESSION_TTL_MINUTES) {
    throw new Error(
      "Invalid environment configuration:\n" +
        `  - ADMIN_SESSION_IDLE_MINUTES (${env.ADMIN_SESSION_IDLE_MINUTES}) must not exceed ` +
        `ADMIN_SESSION_TTL_MINUTES (${env.ADMIN_SESSION_TTL_MINUTES}); as written the idle timeout never fires`,
    );
  }

  if (env.ADMIN_PASSWORD_HASH) {
    parseAdminPasswordHash(env.ADMIN_PASSWORD_HASH);
  }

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

    // Console and disabled transports do not send real email.
    if (env.EMAIL_TRANSPORT === "console" || env.EMAIL_TRANSPORT === "disabled") {
      problems.push(
        `  - EMAIL_TRANSPORT: "${env.EMAIL_TRANSPORT}" never sends any email; use "graph" or "smtp" in production`,
      );
    }

    // Microsoft Graph configuration.
    if (env.EMAIL_TRANSPORT === "graph") {
      if (!env.MS_GRAPH_TENANT_ID) {
        problems.push("  - MS_GRAPH_TENANT_ID: required when EMAIL_TRANSPORT is graph");
      }

      if (!env.MS_GRAPH_CLIENT_ID) {
        problems.push("  - MS_GRAPH_CLIENT_ID: required when EMAIL_TRANSPORT is graph");
      }

      if (!env.MS_GRAPH_CLIENT_SECRET) {
        problems.push("  - MS_GRAPH_CLIENT_SECRET: required when EMAIL_TRANSPORT is graph");
      }

      if (!env.MS_GRAPH_SENDER || !z.email().safeParse(env.MS_GRAPH_SENDER).success) {
        problems.push(
          "  - MS_GRAPH_SENDER: a valid sender email is required when EMAIL_TRANSPORT is graph",
        );
      }
    }

    // SMTP settings are required only when SMTP is selected.
    if (env.EMAIL_TRANSPORT === "smtp") {
      if (env.MAIL_HOST === "localhost") {
        problems.push("  - MAIL_HOST: still the local default; point it at a real mail server");
      }

      if (env.MAIL_FROM.includes("@localhost")) {
        problems.push("  - MAIL_FROM: still the local default; set a deliverable sender address");
      }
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
