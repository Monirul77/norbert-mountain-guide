/*
 * Chat orchestration: system prompt -> streamed answer, with an optional tool
 * round in the middle.
 *
 * The first completion is streamed with tools offered, so words reach the
 * visitor as they are generated. Whether the model wanted a tool is only known
 * once that stream ends, which costs nothing: a tool-calling response carries
 * little or no prose, and any short preamble it does emit is text the visitor
 * can usefully see while the tool runs.
 *
 * The alternative — a non-streamed round to decide first — made
 * time-to-first-token equal to full generation time on every question that
 * needed no tool, which is nearly all of them.
 */
import type { FastifyBaseLogger } from "fastify";

import type { ChatRequest } from "./chat.schema.js";
import type { LlmClient, LlmMessage, LlmStreamResult } from "./llm.js";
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
    const attempt = llm.stream({ messages, tools: CHAT_TOOLS, signal });

    // Pass text straight through, but keep a copy: if a tool call turns up,
    // the preamble the visitor just read belongs in the assistant message the
    // follow-up call is built from.
    let preamble = "";
    let result: LlmStreamResult;
    while (true) {
      const { value, done } = await attempt.next();
      if (done) {
        result = value;
        break;
      }
      preamble += value;
      yield value;
    }

    telemetry.promptTokens += result.promptTokens;
    telemetry.completionTokens += result.completionTokens;

    // No tool wanted: the answer was streamed in full above, as it was made.
    if (result.toolCalls.length === 0) return telemetry;

    messages.push({
      role: "assistant",
      content: preamble || null,
      tool_calls: result.toolCalls,
    });

    // Parallel calls are permitted by the wire format; run them together.
    const results = await Promise.all(
      result.toolCalls.map(async (call) => ({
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
  const final = llm.stream({ messages, signal });
  while (true) {
    const { value, done } = await final.next();
    if (done) {
      telemetry.promptTokens += value.promptTokens;
      telemetry.completionTokens += value.completionTokens;
      break;
    }
    yield value;
  }

  return telemetry;
}
