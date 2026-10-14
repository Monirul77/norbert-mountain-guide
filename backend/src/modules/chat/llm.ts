/*
 * OpenRouter adapter — the single provider boundary.
 *
 * Everything OpenAI-wire-format-specific lives in this file: the
 * /chat/completions shape, `tools` as JSON-schema functions, `tool_calls` on
 * the response, and the SSE delta stream terminated by `[DONE]`.
 *
 * chat.service.ts talks only to the two functions exported here, so swapping
 * provider (or calling Anthropic directly) is a change to this file alone,
 * and the service is unit-testable by substituting a stub.
 */
import type { Env } from "../../config/env.js";
import { AppError } from "../../lib/errors.js";

/** A message in provider wire format. `tool` carries a tool's return value. */
export type LlmMessage =
  | { role: "system" | "user"; content: string }
  | { role: "assistant"; content: string | null; tool_calls?: LlmToolCall[] }
  | { role: "tool"; tool_call_id: string; content: string };

export interface LlmToolCall {
  id: string;
  type: "function";
  function: { name: string; arguments: string };
}

/** A tool offered to the model, in JSON-schema form. */
export interface LlmToolDefinition {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
}

export interface LlmRequest {
  messages: LlmMessage[];
  tools?: LlmToolDefinition[];
  signal?: AbortSignal;
}

export interface LlmCompletion {
  /** Assistant text. Empty when the model chose to call a tool instead. */
  content: string;
  /** Present when the model wants tools run before it will answer. */
  toolCalls: LlmToolCall[];
  usage: { promptTokens: number; completionTokens: number };
}

/** The adapter surface chat.service.ts depends on. Tests pass a stub. */
export interface LlmClient {
  complete(request: LlmRequest): Promise<LlmCompletion>;
  stream(request: LlmRequest): AsyncGenerator<string, LlmUsage, void>;
}

export interface LlmUsage {
  promptTokens: number;
  completionTokens: number;
}

/** Upstream took too long. Kept well under any proxy's idle timeout. */
const REQUEST_TIMEOUT_MS = 45_000;

function buildHeaders(env: Env): Record<string, string> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
    "Content-Type": "application/json",
    // OpenRouter attributes usage on its dashboard with these two.
    "X-Title": env.CHAT_SITE_NAME,
  };
  if (env.CHAT_SITE_URL) headers["HTTP-Referer"] = env.CHAT_SITE_URL;
  return headers;
}

function buildBody(env: Env, request: LlmRequest, stream: boolean): string {
  return JSON.stringify({
    model: env.OPENROUTER_MODEL,
    messages: request.messages,
    max_tokens: env.CHAT_MAX_OUTPUT_TOKENS,
    // Low but not zero: answers should be reproducible and stick to the
    // knowledge base, with just enough variation to not sound canned.
    temperature: 0.3,
    ...(request.tools?.length ? { tools: request.tools } : {}),
    ...(stream ? { stream: true, stream_options: { include_usage: true } } : {}),
  });
}

/**
 * Combines the caller's abort signal with a timeout, so a hung upstream call
 * cannot pin a Fastify worker open indefinitely.
 */
function withTimeout(signal: AbortSignal | undefined): {
  signal: AbortSignal;
  done: () => void;
} {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error("upstream timeout")), REQUEST_TIMEOUT_MS);

  const onAbort = () => controller.abort();
  signal?.addEventListener("abort", onAbort, { once: true });

  return {
    signal: controller.signal,
    done: () => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
    },
  };
}

async function postToOpenRouter(
  env: Env,
  request: LlmRequest,
  stream: boolean,
  signal: AbortSignal,
): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(`${env.OPENROUTER_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: buildHeaders(env),
      body: buildBody(env, request, stream),
      signal,
    });
  } catch (cause) {
    throw new AppError(
      503,
      "UPSTREAM_ERROR",
      "The assistant is unreachable right now. Please try again shortly.",
      undefined,
      { cause },
    );
  }

  if (!response.ok) {
    // Read the body for the log, but never surface it — provider errors can
    // echo request content and occasionally the model name or key prefix.
    const detail = await response.text().catch(() => "");
    throw new AppError(
      response.status === 429 ? 429 : 502,
      response.status === 429 ? "RATE_LIMITED" : "UPSTREAM_ERROR",
      response.status === 429
        ? "The assistant is busy right now. Please try again in a moment."
        : "The assistant could not answer just now. Please try again.",
      undefined,
      { cause: new Error(`OpenRouter ${response.status}: ${detail.slice(0, 500)}`) },
    );
  }

  return response;
}

/** Parses one SSE `data:` payload. Returns null for keep-alives and `[DONE]`. */
function parseSseData(line: string): Record<string, unknown> | null {
  if (!line.startsWith("data:")) return null;
  const payload = line.slice(5).trim();
  if (payload === "" || payload === "[DONE]") return null;
  try {
    return JSON.parse(payload) as Record<string, unknown>;
  } catch {
    // OpenRouter occasionally emits comment lines; skip rather than fail.
    return null;
  }
}

export function createOpenRouterClient(env: Env): LlmClient {
  return {
    async complete(request) {
      const { signal, done } = withTimeout(request.signal);
      try {
        const response = await postToOpenRouter(env, request, false, signal);
        const body = (await response.json()) as {
          choices?: { message?: { content?: string | null; tool_calls?: LlmToolCall[] } }[];
          usage?: { prompt_tokens?: number; completion_tokens?: number };
        };

        const message = body.choices?.[0]?.message;
        return {
          content: message?.content ?? "",
          toolCalls: message?.tool_calls ?? [],
          usage: {
            promptTokens: body.usage?.prompt_tokens ?? 0,
            completionTokens: body.usage?.completion_tokens ?? 0,
          },
        };
      } finally {
        done();
      }
    },

    async *stream(request) {
      const { signal, done } = withTimeout(request.signal);
      const usage: LlmUsage = { promptTokens: 0, completionTokens: 0 };

      try {
        const response = await postToOpenRouter(env, request, true, signal);
        if (!response.body) {
          throw new AppError(
            502,
            "UPSTREAM_ERROR",
            "The assistant returned an empty response. Please try again.",
          );
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done: finished, value } = await reader.read();
          if (finished) break;

          buffer += decoder.decode(value, { stream: true });

          // SSE events are separated by a blank line. Keep the trailing
          // partial event in the buffer for the next chunk.
          const events = buffer.split("\n\n");
          buffer = events.pop() ?? "";

          for (const event of events) {
            for (const line of event.split("\n")) {
              const data = parseSseData(line.trim());
              if (!data) continue;

              const choices = data.choices as
                | { delta?: { content?: string | null } }[]
                | undefined;
              const text = choices?.[0]?.delta?.content;
              if (text) yield text;

              const u = data.usage as
                | { prompt_tokens?: number; completion_tokens?: number }
                | undefined;
              if (u) {
                usage.promptTokens = u.prompt_tokens ?? usage.promptTokens;
                usage.completionTokens = u.completion_tokens ?? usage.completionTokens;
              }
            }
          }
        }

        return usage;
      } finally {
        done();
      }
    },
  };
}
