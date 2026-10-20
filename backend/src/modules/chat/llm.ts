/*
 * OpenRouter adapter — the single provider boundary.
 *
 * Everything OpenAI-wire-format-specific lives in this file: the
 * /chat/completions shape, `tools` as JSON-schema functions, `tool_calls` on
 * the response, and the SSE delta stream terminated by `[DONE]`.
 *
 * chat.service.ts talks only to the client exported here, so swapping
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

export interface LlmUsage {
  promptTokens: number;
  completionTokens: number;
}

/**
 * What a finished stream reports back.
 *
 * `toolCalls` is populated when the model chose to call tools rather than —
 * or before — answering in prose. Accumulating them from the delta frames is
 * what lets the first call stream: there is no need for a separate
 * non-streamed round just to discover whether a tool is wanted.
 */
export interface LlmStreamResult extends LlmUsage {
  toolCalls: LlmToolCall[];
}

/** The adapter surface chat.service.ts depends on. Tests pass a stub. */
export interface LlmClient {
  stream(request: LlmRequest): AsyncGenerator<string, LlmStreamResult, void>;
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

function buildBody(env: Env, request: LlmRequest): string {
  return JSON.stringify({
    model: env.OPENROUTER_MODEL,
    messages: request.messages,
    max_tokens: env.CHAT_MAX_OUTPUT_TOKENS,
    // Low but not zero: answers should be reproducible and stick to the
    // knowledge base, with just enough variation to not sound canned.
    temperature: 0.3,
    ...(request.tools?.length ? { tools: request.tools } : {}),
    // Always streamed: tool calls are recovered from the delta frames, so
    // there is never a reason to wait for a whole response.
    stream: true,
    stream_options: { include_usage: true },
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
  signal: AbortSignal,
): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(`${env.OPENROUTER_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: buildHeaders(env),
      body: buildBody(env, request),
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

/** A `tool_calls` fragment as it arrives on one delta frame. */
interface ToolCallDelta {
  index?: number;
  id?: string;
  type?: "function";
  function?: { name?: string; arguments?: string };
}

/**
 * Folds one frame's `tool_calls` fragments into the accumulator.
 *
 * The wire format splits a single call across frames, keyed by `index`: `id`
 * and `function.name` arrive once, while `function.arguments` comes as string
 * fragments that have to be concatenated in arrival order.
 */
function accumulateToolCalls(into: Map<number, LlmToolCall>, deltas: ToolCallDelta[]): void {
  for (const delta of deltas) {
    const index = delta.index ?? 0;
    const call = into.get(index) ?? {
      id: "",
      type: "function" as const,
      function: { name: "", arguments: "" },
    };

    if (delta.id) call.id = delta.id;
    if (delta.function?.name) call.function.name = delta.function.name;
    if (delta.function?.arguments) call.function.arguments += delta.function.arguments;

    into.set(index, call);
  }
}

export function createOpenRouterClient(env: Env): LlmClient {
  return {
    async *stream(request) {
      const { signal, done } = withTimeout(request.signal);
      const usage: LlmUsage = { promptTokens: 0, completionTokens: 0 };
      const toolCalls = new Map<number, LlmToolCall>();

      try {
        const response = await postToOpenRouter(env, request, signal);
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
                | { delta?: { content?: string | null; tool_calls?: ToolCallDelta[] } }[]
                | undefined;
              const delta = choices?.[0]?.delta;

              // Text goes out the moment it arrives; tool fragments are only
              // collected, since they mean nothing until the stream ends.
              if (delta?.content) yield delta.content;
              if (delta?.tool_calls?.length) accumulateToolCalls(toolCalls, delta.tool_calls);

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

        return { ...usage, toolCalls: [...toolCalls.values()] };
      } finally {
        done();
      }
    },
  };
}
