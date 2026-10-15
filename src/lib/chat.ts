/*
 * Chat transport for the assistant widget.
 *
 * Mirrors src/lib/api.ts — same base URL, same "throw one error type"
 * contract — but the chat endpoint answers with Server-Sent Events rather
 * than a JSON envelope, so this reads the stream itself.
 *
 * EventSource is not usable here: it only issues GET requests, and the
 * conversation goes up in a POST body.
 */

// Inlined at build time by Next.js. Kept identical to src/lib/api.ts so both
// transports always reach the same backend — swap the commented line there
// and here together.
// const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "https://norbert-mountain-guide-backend-88zn.onrender.com";
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export class ChatError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ChatError";
  }
}

/**
 * The locale's wording for the failures this transport raises itself.
 *
 * Mirrors the `postForm` options in src/lib/api.ts: a message carried inside
 * the backend's error envelope is its own and is shown as it arrives, so only
 * the failures raised here need translating.
 */
export interface ChatErrorMessages {
  /** The request never reached the backend. */
  unreachable: string;
  /** It failed with no usable message of its own. */
  unanswered: string;
}

/** One parsed SSE event. */
interface SseEvent {
  event: string;
  data: Record<string, unknown>;
}

function parseEventBlock(block: string): SseEvent | null {
  let event = "";
  let raw = "";

  for (const line of block.split("\n")) {
    if (line.startsWith("event:")) event = line.slice(6).trim();
    else if (line.startsWith("data:")) raw += line.slice(5).trim();
  }

  if (!event || !raw) return null;
  try {
    return { event, data: JSON.parse(raw) as Record<string, unknown> };
  } catch {
    return null;
  }
}

/**
 * Sends the conversation and yields the reply in chunks as they arrive.
 *
 * Throws `ChatError` for every failure — network, non-2xx, or an `error`
 * event mid-stream — so the caller only ever catches one type. An abort
 * propagates as the caller's own AbortError and is not wrapped.
 */
export async function* streamChat(
  messages: ChatMessage[],
  errors: ChatErrorMessages,
  signal?: AbortSignal,
): AsyncGenerator<string, void, void> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/api/v1/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages }),
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ChatError(errors.unreachable);
  }

  if (!response.ok) {
    // Validation and "switched off" come back as the standard JSON envelope,
    // because they happen before the stream starts.
    let message = errors.unanswered;
    try {
      const body = (await response.json()) as { error?: { message?: string } };
      if (body?.error?.message) message = body.error.message;
    } catch {
      // Keep the generic message.
    }
    throw new ChatError(message);
  }

  if (!response.body) throw new ChatError(errors.unanswered);

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });

    // Events are separated by a blank line; keep any partial tail buffered.
    const blocks = buffer.split("\n\n");
    buffer = blocks.pop() ?? "";

    for (const block of blocks) {
      const parsed = parseEventBlock(block.trim());
      if (!parsed) continue;

      if (parsed.event === "delta") {
        const text = parsed.data.text;
        if (typeof text === "string" && text) yield text;
      } else if (parsed.event === "error") {
        const message = parsed.data.message;
        throw new ChatError(typeof message === "string" ? message : errors.unanswered);
      } else if (parsed.event === "done") {
        return;
      }
    }
  }
}
