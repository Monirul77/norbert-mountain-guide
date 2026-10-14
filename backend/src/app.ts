/*
 * Fastify application factory.
 *
 * buildApp() returns a fully configured, *not yet listening* instance so tests
 * can drive it with app.inject(). src/index.ts is the only place that listens.
 */
import Fastify, { type FastifyError, type FastifyInstance } from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";

import { getEnv, type Env } from "./config/env.js";
import { checkDatabase, openDatabase, type Database_, type DatabaseHandle } from "./db/client.js";
import { runMigrations } from "./db/migrate.js";
import { createEmailTransport, type EmailTransport } from "./lib/email/index.js";
import { AppError, buildErrorEnvelope, type ErrorCode } from "./lib/errors.js";
import { registerChatRoutes } from "./modules/chat/chat.routes.js";
import type { LlmClient } from "./modules/chat/llm.js";
import { registerFeedbackRoutes } from "./modules/feedback/feedback.routes.js";
import { registerRegistrationRoutes } from "./modules/registration/registration.routes.js";
import { registerSkillAssessmentRoutes } from "./modules/skillAssessment/skillAssessment.routes.js";
import { registerWaiverRoutes } from "./modules/waiver/waiver.routes.js";

/** Generous for the four contact forms; small enough to shrug off junk payloads. */
const BODY_LIMIT_BYTES = 32 * 1024;

const RATE_LIMIT_MAX = 100;
const RATE_LIMIT_WINDOW = "15 minutes";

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
}

/**
 * Field names that must never reach the logs. `medical` is the waiver's
 * special-category health data (Phase 5) — redacting it here means it is
 * impossible to leak it by accident once that route lands.
 */
const REDACTED_PATHS = [
  "req.headers.authorization",
  "req.headers.cookie",
  "req.body.medical",
  "body.medical",
  "*.medical",
];

export async function buildApp(options: BuildAppOptions = {}): Promise<FastifyInstance> {
  const env = options.env ?? getEnv();

  const app = Fastify({
    bodyLimit: BODY_LIMIT_BYTES,
    trustProxy: env.TRUST_PROXY,
    genReqId: (req) => {
      const incoming = req.headers["x-request-id"];
      return typeof incoming === "string" && incoming.length > 0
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
    runMigrations(database.db);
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
    if (ownsDatabase) database.close();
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
    reply
      .status(404)
      .send(
        buildErrorEnvelope(
          request.id,
          "NOT_FOUND",
          `Route ${request.method} ${request.url} not found.`,
        ),
      );
  });

  registerRegistrationRoutes(app);
  registerFeedbackRoutes(app);
  registerSkillAssessmentRoutes(app);
  registerWaiverRoutes(app);
  registerChatRoutes(app, { llm: options.llm });

  app.get("/healthz", async () => ({ ok: true, status: "healthy" }));

  app.get("/readyz", async (_request, reply) => {
    try {
      checkDatabase(database.db);
    } catch (error) {
      app.log.error({ err: error }, "database readiness check failed");
      return reply.status(503).send({
        ok: false,
        status: "unavailable",
        checks: {
          database: { status: "error", message: "SQLite is unreachable or not migrated." },
        },
      });
    }

    return {
      ok: true,
      status: "ready",
      checks: {
        database: { status: "ok", message: `SQLite reachable at ${database.path}` },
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
