/*
 * POST /api/v1/chat — Server-Sent Events.
 *
 * Differs from the four form routes in two ways worth knowing:
 *
 *   - It streams. Once the first byte is written the status code is already
 *     sent, so a failure mid-answer cannot become an HTTP error; it is
 *     delivered as a terminal `error` event instead and the widget renders it
 *     inline. Failures *before* the first byte still throw and go through the
 *     normal error handler.
 *   - It stores nothing. Visitor messages are personal data with no retention
 *     policy behind them, so only aggregate telemetry reaches the log.
 */
import type { OutgoingHttpHeaders } from "node:http";
import type { FastifyInstance, FastifyReply } from "fastify";

import { AppError, validationErrorFromZod } from "../../lib/errors.js";
import { CHAT_RATE_LIMIT } from "../../lib/rateLimits.js";
import { chatRequestSchema } from "./chat.schema.js";
import { streamChatReply } from "./chat.service.js";
import { createOpenRouterClient, type LlmClient } from "./llm.js";

export interface ChatRouteOptions {
  /** Test seam: substitutes the provider so tests never spend money. */
  llm?: LlmClient;
}

/** SSE frame. Content is JSON-encoded so newlines survive the line protocol. */
function sendEvent(reply: FastifyReply, event: string, data: unknown): void {
  reply.raw.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

export function registerChatRoutes(app: FastifyInstance, options: ChatRouteOptions = {}): void {
  // Built once: the system prompt is large and assembling it per request would
  // be wasted work on every message.
  const llm = options.llm ?? createOpenRouterClient(app.env);

  app.post(
    "/api/v1/chat",
    { config: { rateLimit: CHAT_RATE_LIMIT } },
    async (request, reply) => {
      if (!app.env.CHAT_ENABLED) {
        throw new AppError(
          503,
          "SERVICE_UNAVAILABLE",
          "The assistant is not available right now.",
        );
      }

      const parsed = chatRequestSchema.safeParse(request.body);
      if (!parsed.success) throw validationErrorFromZod(parsed.error);

      // Abort the upstream call if the visitor closes the tab mid-answer,
      // rather than paying for tokens nobody will read.
      //
      // This listens on the RESPONSE socket, not the request. `request.raw`
      // emits "close" as soon as the request body has been fully read, which
      // for a POST is immediately — listening there aborts every call a few
      // milliseconds in. `reply.raw` closes when the connection does, and the
      // writableEnded guard distinguishes a client that went away from our
      // own reply.raw.end() below.
      const controller = new AbortController();
      reply.raw.on("close", () => {
        if (!reply.raw.writableEnded) controller.abort();
      });

      // Take ownership of the socket: everything below writes to reply.raw
      // directly, so Fastify must not try to serialize a reply of its own.
      reply.hijack();

      // Carry over everything the plugins already set on the Fastify reply.
      // hijack() skips Fastify's reply lifecycle, so without this the CORS
      // headers @fastify/cors added in its onRequest hook are dropped and the
      // browser rejects the response — even though the OPTIONS preflight,
      // which the plugin answers itself, succeeds. The result is a route that
      // works from curl and fails from a page.
      const pluginHeaders: OutgoingHttpHeaders = {};
      for (const [name, value] of Object.entries(reply.getHeaders())) {
        if (value !== undefined) pluginHeaders[name] = value;
      }

      reply.raw.writeHead(200, {
        ...pluginHeaders,
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        // Render and most reverse proxies buffer responses by default, which
        // would defeat streaming entirely.
        "X-Accel-Buffering": "no",
      });

      const startedAt = Date.now();
      let chunks = 0;

      try {
        const stream = streamChatReply(parsed.data, {
          llm,
          log: request.log,
          signal: controller.signal,
        });

        while (true) {
          const { value, done } = await stream.next();
          if (done) {
            sendEvent(reply, "done", { ok: true });
            request.log.info(
              {
                event: "chat.completed",
                model: app.env.OPENROUTER_MODEL,
                promptTokens: value.promptTokens,
                completionTokens: value.completionTokens,
                toolCalls: value.toolCalls,
                turns: parsed.data.messages.length,
                chunks,
                durationMs: Date.now() - startedAt,
              },
              "chat answered",
            );
            break;
          }
          chunks += 1;
          sendEvent(reply, "delta", { text: value });
        }
      } catch (error) {
        if (controller.signal.aborted) {
          request.log.info({ event: "chat.aborted" }, "visitor closed the connection");
        } else {
          request.log.error({ err: error, event: "chat.failed" }, "chat request failed");
          sendEvent(reply, "error", {
            message:
              error instanceof AppError
                ? error.message
                : "The assistant could not answer just now. Please try again.",
          });
        }
      } finally {
        reply.raw.end();
      }
    },
  );
}
