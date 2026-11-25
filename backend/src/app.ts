/*
 * Fastify application factory.
 *
 * buildApp() returns a fully configured, *not yet listening* instance so tests
 * can drive it with app.inject(). src/index.ts is the only place that listens.
 */
import Fastify, { type FastifyError, type FastifyInstance } from "fastify";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import multipart from "@fastify/multipart";
import rateLimit from "@fastify/rate-limit";

import { getEnv, type Env } from "./config/env.js";
import { checkDatabase, openDatabase, type Database_, type DatabaseHandle } from "./db/client.js";
import { runMigrations } from "./db/migrate.js";
import { createEmailTransport, type EmailTransport } from "./lib/email/index.js";
import { AppError, buildErrorEnvelope, type ErrorCode } from "./lib/errors.js";
import { registerAdminReadRoutes } from "./modules/admin/admin.read.routes.js";
import { registerAdminRoutes, type AdminRoutesOptions } from "./modules/admin/admin.routes.js";
import { registerAdminStatic } from "./modules/admin/admin.static.js";
import { registerAdminWriteRoutes } from "./modules/admin/admin.write.routes.js";
import { registerChatRoutes } from "./modules/chat/chat.routes.js";
import type { LlmClient } from "./modules/chat/llm.js";
import {
  MAX_CONTENT_IMAGE_BYTES,
  registerContentRoutes,
  registerAdminContentRoutes,
} from "./modules/content/content.routes.js";
import { registerFeedbackRoutes } from "./modules/feedback/feedback.routes.js";
import { registerRegistrationRoutes } from "./modules/registration/registration.routes.js";
import { registerSkillAssessmentRoutes } from "./modules/skillAssessment/skillAssessment.routes.js";
import { registerWaiverRoutes } from "./modules/waiver/waiver.routes.js";

/** Generous for the four contact forms; small enough to shrug off junk payloads. */
const BODY_LIMIT_BYTES = 32 * 1024;

const RATE_LIMIT_MAX = 100;
const RATE_LIMIT_WINDOW = "15 minutes";
const PACKAGE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export interface BuildAppOptions {
  env?: Env;
  /**
   * Reuse an already-open database instead of opening one from DATABASE_URL.
   * Tests pass an in-memory handle; when they do, the app does not own it and
   * will not close it.
   */
  database?: DatabaseHandle;
  /** Apply pending migrations during boot. Off by default in production. */
  migrate?: boolean;
  /**
   * Redirect log output to a custom writable stream instead of stdout.
   * Exists for tests that need to inspect what was actually logged — e.g.
   * proving the waiver's medical notes never reach the log stream even when
   * a handler logs its own "submission received" event. Never set outside
   * tests; mutually exclusive with the pino-pretty transport used in
   * development, so supplying one disables the other.
   */
  loggerStream?: NodeJS.WritableStream;
  /**
   * Reuse an already-built email transport instead of creating one from
   * `EMAIL_TRANSPORT`. Tests pass a fake transport here to deterministically
   * exercise the "email succeeded" and "email failed" paths without a real
   * mail server; when they do, the app does not own it and will not close it
   * on shutdown (the same ownership rule `database` follows above).
   */
  emailTransport?: EmailTransport;
  /**
   * Reuse an already-built chat model client instead of creating an
   * OpenRouter one from the environment. Tests pass a stub here so the chat
   * route can be exercised without a key and without spending money — the
   * same ownership rule `database` and `emailTransport` follow above.
   */
  llm?: LlmClient;
  /**
   * Extra routes to mount inside the admin portal's gated scope, alongside
   * the real read endpoints. Tests pass probe routes here to prove the
   * `requireAdmin` gate covers whatever is registered through it. Ignored
   * entirely when ADMIN_ENABLED is false.
   */
  adminProtectedRoutes?: AdminRoutesOptions["protectedRoutes"];
  /**
   * Where the built admin SPA lives, overriding ADMIN_STATIC_DIR. Tests point
   * this at a fixture directory; nothing else should set it.
   */
  adminStaticDir?: string;
  /** Persistent directory for content images. Tests use a temporary directory. */
  contentUploadDir?: string;
}

/**
 * Field names that must never reach the logs. `medical` is the waiver's
 * special-category health data — redacting it here means it is impossible to
 * leak it by accident. The credential paths are the admin portal's: a login
 * body carries a plaintext password, and a session token is a bearer
 * credential for as long as the session lives, so neither may ever be
 * reconstructable from a log line.
 *
 * This is the first of two layers. The second is `redactSensitiveFields()` in
 * src/lib/logging.ts, which a handler applies to a body it logs deliberately;
 * the two lists are kept in step on purpose.
 */
const REDACTED_PATHS = [
  "req.headers.authorization",
  "req.headers.cookie",
  "req.body.medical",
  "body.medical",
  "*.medical",
  "*.password",
  "*.token",
  "*.sessionToken",
];

/**
 * What an inbound `x-request-id` may contain before it is adopted as the
 * request id. The value is echoed into every log line for the request and
 * into the error envelope, so an unvalidated one is a log-injection and
 * response-reflection vector; anything that does not match gets a fresh UUID
 * instead. Deliberately narrow: ids worth correlating are already
 * UUID/ULID-shaped.
 */
const REQUEST_ID_PATTERN = /^[A-Za-z0-9._-]{1,64}$/;

/**
 * How much of a request URL the 404 envelope will echo back. The URL is
 * attacker-controlled and ends up in both the response body and the logs;
 * reflecting a 4KB path verbatim helps nobody debug anything.
 */
const NOT_FOUND_URL_MAX = 120;

export async function buildApp(options: BuildAppOptions = {}): Promise<FastifyInstance> {
  const env = options.env ?? getEnv();

  const app = Fastify({
    bodyLimit: BODY_LIMIT_BYTES,
    trustProxy: env.TRUST_PROXY,
    genReqId: (req) => {
      const incoming = req.headers["x-request-id"];
      return typeof incoming === "string" && REQUEST_ID_PATTERN.test(incoming)
        ? incoming
        : crypto.randomUUID();
    },
    logger: {
      level: env.LOG_LEVEL,
      redact: { paths: REDACTED_PATHS, censor: "[redacted]" },
      // Request bodies are never serialized into the logs. Phase 5 adds the
      // waiver route; this keeps that data out of the log stream by default.
      serializers: {
        req(request) {
          return {
            method: request.method,
            url: request.url,
            remoteAddress: request.ip,
          };
        },
      },
      ...(options.loggerStream ? { stream: options.loggerStream } : {}),
      ...(env.NODE_ENV === "development" && !options.loggerStream
        ? {
            transport: {
              target: "pino-pretty",
              options: { translateTime: "HH:MM:ss Z", ignore: "pid,hostname" },
            },
          }
        : {}),
    },
  });

  const ownsDatabase = options.database === undefined;
  const database = options.database ?? openDatabase(env.DATABASE_URL);

  if (options.migrate ?? env.NODE_ENV !== "production") {
    await runMigrations(database.db, {
      // Tests give each app its own Postgres schema; the migration
      // bookkeeping has to live there too, or the second app in a run would
      // see every migration as already applied and get no tables.
      ...(database.schema ? { migrationsSchema: database.schema } : {}),
    });
  }

  // Nodemailer's transport is lazy — constructing it never opens a network
  // connection, so this is safe even when EMAIL_TRANSPORT=smtp points at a
  // server that isn't running (a form route only connects to it on send).
  const ownsEmailTransport = options.emailTransport === undefined;
  const emailTransport = options.emailTransport ?? createEmailTransport(env, app.log);

  app.decorate("env", env);
  app.decorate("db", database.db);
  app.decorate("email", emailTransport);

  app.addHook("onClose", async () => {
    // Only close what we opened; a caller-supplied handle stays the caller's.
    if (ownsDatabase) await database.close();
    if (ownsEmailTransport) await emailTransport.close?.();
  });

  await app.register(helmet, {
    // The API only ever returns JSON, so a CSP would protect nothing.
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
  });

  await app.register(cors, {
    // Exact-origin allowlist. The frontend is a static export served from a
    // different origin, so this is the real trust boundary.
    origin: env.CORS_ALLOWED_ORIGINS,
    credentials: false,
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["content-type", "x-request-id"],
    maxAge: 86400,
  });

  await app.register(rateLimit, {
    max: RATE_LIMIT_MAX,
    timeWindow: RATE_LIMIT_WINDOW,
  });
  await app.register(multipart, {
    limits: {
      fileSize: MAX_CONTENT_IMAGE_BYTES,
      files: 1,
      fields: 0,
      parts: 1,
    },
  });

  app.setErrorHandler((error: FastifyError | AppError, request, reply) => {
    // AppError (thrown by form validation — see src/lib/errors.ts) already
    // carries the exact status/code/fieldErrors the response should use;
    // only a genuinely unexpected error needs the generic guesswork below.
    if (error instanceof AppError) {
      if (error.statusCode >= 500) {
        request.log.error({ err: error }, "request failed");
      } else {
        request.log.warn(
          { code: error.code, statusCode: error.statusCode, reason: error.message },
          "request rejected",
        );
      }
      reply
        .status(error.statusCode)
        .send(buildErrorEnvelope(request.id, error.code, error.message, error.fieldErrors));
      return;
    }

    const statusCode = error.statusCode ?? 500;
    const code = resolveErrorCode(error, statusCode) as ErrorCode;
    const message =
      statusCode >= 500 ? "Something went wrong. Please try again." : error.message;

    if (statusCode >= 500) {
      request.log.error({ err: error }, "request failed");
    } else {
      request.log.warn({ code, statusCode, reason: error.message }, "request rejected");
    }

    reply.status(statusCode).send(buildErrorEnvelope(request.id, code, message));
  });

  app.setNotFoundHandler((request, reply) => {
    // Truncated before it is reflected: see NOT_FOUND_URL_MAX.
    const url =
      request.url.length > NOT_FOUND_URL_MAX
        ? `${request.url.slice(0, NOT_FOUND_URL_MAX)}…`
        : request.url;

    reply
      .status(404)
      .send(buildErrorEnvelope(request.id, "NOT_FOUND", `Route ${request.method} ${url} not found.`));
  });

  registerRegistrationRoutes(app);
  registerFeedbackRoutes(app);
  registerSkillAssessmentRoutes(app);
  registerWaiverRoutes(app);
  const contentUploadDir = options.contentUploadDir ?? resolve(PACKAGE_ROOT, env.CONTENT_UPLOAD_DIR);
  await registerContentRoutes(app, contentUploadDir);
  registerChatRoutes(app, { llm: options.llm });

  /*
   * The admin portal, registered only when switched on. While ADMIN_ENABLED
   * is false nothing admin-related exists: no cookie parsing, no login route,
   * and every /api/v1/admin/* path falls through to the normal 404 — so a
   * deployment that has not configured a password cannot accidentally serve
   * a login form.
   */
  if (env.ADMIN_ENABLED) {
    await registerAdminRoutes(app, {
      protectedRoutes: (scope) => {
        registerAdminReadRoutes(scope);
        registerAdminWriteRoutes(scope);
        registerAdminContentRoutes(scope, contentUploadDir);
        // Additive, never a replacement: a test's probe routes join the real
        // ones inside the same gated scope, so a route-table walk still sees
        // everything the portal actually serves.
        options.adminProtectedRoutes?.(scope);
      },
    });

    /*
     * The SPA itself, at /admin and /_next. Separate from the API scope
     * above because it is a different kind of thing on a different prefix:
     * it answers with HTML and JavaScript, carries a CSP, and is exempt
     * from the rate limit the API relies on.
     */
    await registerAdminStatic(app, {
      ...(options.adminStaticDir ? { root: options.adminStaticDir } : {}),
    });
  }

  app.get("/healthz", async () => ({ ok: true, status: "healthy" }));

  app.get("/readyz", async (_request, reply) => {
    try {
      await checkDatabase(database.db);
    } catch (error) {
      app.log.error({ err: error }, "database readiness check failed");
      return reply.status(503).send({
        ok: false,
        status: "unavailable",
        checks: {
          database: { status: "error", message: "PostgreSQL is unreachable or not migrated." },
        },
      });
    }

    return {
      ok: true,
      status: "ready",
      checks: {
        // `database.url` has its password redacted — see redactUrl().
        database: { status: "ok", message: `PostgreSQL reachable at ${database.url}` },
      },
    };
  });

  return app;
}

function resolveErrorCode(error: { code?: string }, statusCode: number): string {
  if (error.code === "FST_ERR_CTP_BODY_TOO_LARGE" || statusCode === 413) {
    return "PAYLOAD_TOO_LARGE";
  }
  if (statusCode === 429) return "RATE_LIMITED";
  if (statusCode === 404) return "NOT_FOUND";
  if (statusCode >= 500) return "INTERNAL_ERROR";
  return error.code ?? "BAD_REQUEST";
}

declare module "fastify" {
  interface FastifyInstance {
    env: Env;
    db: Database_;
    email: EmailTransport;
  }
}
