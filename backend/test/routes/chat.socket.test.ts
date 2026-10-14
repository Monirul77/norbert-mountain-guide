/*
 * Chat over a REAL socket.
 *
 * test/routes/chat.test.ts drives the route with app.inject(), which uses a
 * mock request/response. That is fine for validation and framing, but it
 * cannot catch lifecycle bugs in the raw streams — and one got through:
 * aborting on `request.raw`'s "close" event, which Node emits as soon as the
 * request BODY has been read, cancelled every upstream call a few
 * milliseconds in.
 *
 * It went unnoticed because the stub ignored the abort signal and kept
 * yielding. So the stub here deliberately respects it, and the test asserts
 * both that the full answer arrives and that the signal was never aborted.
 */
import { afterEach, describe, expect, it } from "vitest";

import { buildApp } from "../../src/app.js";
import { parseEnv } from "../../src/config/env.js";
import { openDatabase, type DatabaseHandle } from "../../src/db/client.js";
import type { LlmClient } from "../../src/modules/chat/llm.js";
import { createFakeEmailTransport } from "../helpers/fakeEmailTransport.js";

const CHUNKS = ["Mont ", "Blanc ", "runs ", "six ", "days."];

interface SignalAwareStub extends LlmClient {
  /** True if any call saw its signal aborted before finishing. */
  sawAbort: () => boolean;
}

/**
 * Yields slowly and checks the abort signal between chunks, the way a real
 * provider client does by handing the signal to fetch().
 */
function signalAwareStub(): SignalAwareStub {
  let aborted = false;

  return {
    sawAbort: () => aborted,
    async complete(request) {
      if (request.signal?.aborted) aborted = true;
      return {
        content: "",
        toolCalls: [
          {
            id: "c1",
            type: "function" as const,
            function: {
              name: "get_mountain_conditions",
              arguments: JSON.stringify({ site: "lofoten" }),
            },
          },
        ],
        usage: { promptTokens: 0, completionTokens: 0 },
      };
    },
    async *stream(request) {
      for (const chunk of CHUNKS) {
        await new Promise((resolve) => setTimeout(resolve, 20));
        if (request.signal?.aborted) {
          aborted = true;
          return { promptTokens: 0, completionTokens: 0 };
        }
        yield chunk;
      }
      return { promptTokens: 0, completionTokens: 0 };
    },
  };
}

let database: DatabaseHandle | undefined;
let close: (() => Promise<void>) | undefined;

afterEach(async () => {
  await close?.();
  database?.close();
  close = undefined;
  database = undefined;
});

async function listen(llm: LlmClient) {
  const env = parseEnv({
    NODE_ENV: "test",
    LOG_LEVEL: "silent",
    DATABASE_URL: ":memory:",
    CORS_ALLOWED_ORIGINS: "http://localhost:3000",
    CHAT_ENABLED: "true",
    OPENROUTER_API_KEY: "stub-key",
  });

  database = openDatabase(":memory:");
  const app = await buildApp({
    env,
    database,
    migrate: true,
    emailTransport: createFakeEmailTransport(),
    llm,
  });

  // Port 0 asks the OS for a free port, so the suite never collides with a
  // dev server or another test file.
  await app.listen({ port: 0, host: "127.0.0.1" });
  const address = app.server.address();
  if (typeof address === "string" || address === null) throw new Error("no port");

  close = () => app.close();
  return `http://127.0.0.1:${address.port}`;
}

/** Reads the SSE body and returns the concatenated delta text. */
async function readAnswer(
  baseUrl: string,
): Promise<{ text: string; events: string[]; headers: Headers }> {
  const response = await fetch(`${baseUrl}/api/v1/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "http://localhost:3000" },
    body: JSON.stringify({ messages: [{ role: "user", content: "How long is Mont Blanc?" }] }),
  });

  expect(response.status).toBe(200);
  if (!response.body) throw new Error("no body");

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let text = "";
  const events: string[] = [];

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const blocks = buffer.split("\n\n");
    buffer = blocks.pop() ?? "";
    for (const block of blocks) {
      const lines = block.split("\n");
      const event = lines.find((l) => l.startsWith("event:"))?.slice(6).trim();
      const raw = lines.find((l) => l.startsWith("data:"))?.slice(5).trim();
      if (!event || !raw) continue;
      events.push(event);
      if (event === "delta") text += (JSON.parse(raw) as { text: string }).text;
    }
  }

  return { text, events, headers: response.headers };
}

describe("POST /api/v1/chat over a real socket", () => {
  it("delivers the whole answer without aborting itself", async () => {
    const llm = signalAwareStub();
    const baseUrl = await listen(llm);

    const { text, events } = await readAnswer(baseUrl);

    // The regression: before the fix this was "" and the log said
    // "visitor closed the connection" within ~5ms of the request arriving.
    expect(text).toBe(CHUNKS.join(""));
    expect(events.at(-1)).toBe("done");
    expect(llm.sawAbort()).toBe(false);
  }, 20_000);

  it("keeps the CORS header that reply.hijack() would otherwise drop", async () => {
    // The second regression: hijack() skips Fastify's reply lifecycle, so
    // headers set by @fastify/cors in its onRequest hook never reached the
    // socket. The OPTIONS preflight still passed — the plugin answers that
    // one itself — so the route worked from curl and failed from a browser
    // with "No 'Access-Control-Allow-Origin' header is present".
    const baseUrl = await listen(signalAwareStub());

    const { headers } = await readAnswer(baseUrl);

    expect(headers.get("access-control-allow-origin")).toBe("http://localhost:3000");
    expect(headers.get("content-type")).toContain("text/event-stream");
  }, 20_000);

  it("still aborts upstream when the client really does go away", async () => {
    const llm = signalAwareStub();
    const baseUrl = await listen(llm);

    const controller = new AbortController();
    const response = await fetch(`${baseUrl}/api/v1/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: [{ role: "user", content: "Hello?" }] }),
      signal: controller.signal,
    });

    // Drop the connection part-way through the stub's chunk schedule.
    setTimeout(() => controller.abort(), 40);
    await expect(
      (async () => {
        const reader = response.body!.getReader();
        while (!(await reader.read()).done) {
          /* drain until the abort lands */
        }
      })(),
    ).rejects.toThrow();

    // Give the server a moment to notice the socket closed.
    await new Promise((resolve) => setTimeout(resolve, 250));
    expect(llm.sawAbort()).toBe(true);
  }, 20_000);
});
