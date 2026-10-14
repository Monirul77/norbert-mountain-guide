/*
 * Chat orchestration: system prompt -> optional tool round -> streamed answer.
 *
 * The tool round runs non-streamed because it produces no visitor-visible
 * text; only the final completion is streamed. That keeps the SSE handling
 * simple (text deltas only) without costing perceived latency, since the tool
 * round is a single fast call.
 */
import type { FastifyBaseLogger } from "fastify";

import type { ChatRequest } from "./chat.schema.js";
import type { LlmClient, LlmMessage } from "./llm.js";
import { SYSTEM_PROMPT } from "./systemPrompt.js";
import { CHAT_TOOLS, runToolCall } from "./tools.js";

/** One round is enough: the only tool returns a complete answer in one call. */
const MAX_TOOL_ROUNDS = 1;

export interface ChatTelemetry {
  promptTokens: number;
  completionTokens: number;
  toolCalls: string[];
}

export interface ChatServiceOptions {
  llm: LlmClient;
  log: FastifyBaseLogger;
  signal?: AbortSignal;
}

function toProviderMessages(request: ChatRequest): LlmMessage[] {
  return [
    { role: "system", content: SYSTEM_PROMPT },
    ...request.messages.map((m) => ({ role: m.role, content: m.content }) as LlmMessage),
  ];
}

/**
 * Streams the assistant's reply as text chunks.
 *
 * Yields plain strings; the route frames them as SSE. Returns telemetry for
 * the request log — token counts and which tools ran, never message content.
 */
export async function* streamChatReply(
  request: ChatRequest,
  { llm, log, signal }: ChatServiceOptions,
): AsyncGenerator<string, ChatTelemetry, void> {
  const messages = toProviderMessages(request);
  const telemetry: ChatTelemetry = { promptTokens: 0, completionTokens: 0, toolCalls: [] };

  for (let round = 0; round < MAX_TOOL_ROUNDS; round += 1) {
    const completion = await llm.complete({ messages, tools: CHAT_TOOLS, signal });
    telemetry.promptTokens += completion.usage.promptTokens;
    telemetry.completionTokens += completion.usage.completionTokens;

    if (completion.toolCalls.length === 0) {
      // The model answered directly. Emit that text rather than paying for a
      // second call that would only reproduce it.
      if (completion.content) yield completion.content;
      return telemetry;
    }

    messages.push({
      role: "assistant",
      content: completion.content || null,
      tool_calls: completion.toolCalls,
    });

    // Parallel calls are permitted by the wire format; run them together.
    const results = await Promise.all(
      completion.toolCalls.map(async (call) => ({
        call,
        output: await runToolCall(call),
      })),
    );

    for (const { call, output } of results) {
      telemetry.toolCalls.push(call.function.name);
      messages.push({ role: "tool", tool_call_id: call.id, content: output });
    }

    log.debug({ tools: telemetry.toolCalls }, "chat tool round complete");
  }

  // Tool results are in hand; stream the answer built from them. Tools are
  // withheld here so the model answers instead of calling again.
  const stream = llm.stream({ messages, signal });
  while (true) {
    const { value, done } = await stream.next();
    if (done) {
      telemetry.promptTokens += value.promptTokens;
      telemetry.completionTokens += value.completionTokens;
      break;
    }
    yield value;
  }

  return telemetry;
}
