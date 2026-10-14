/*
 * Wire schema for POST /api/v1/chat.
 *
 * The caps are the cost control. The global 32 KB body limit in app.ts stops
 * an absurd payload; these stop a merely large one from turning into an
 * expensive prompt, since the client sends the whole conversation each turn.
 */
import { z } from "zod";

export const MAX_MESSAGES = 20;
export const MAX_MESSAGE_CHARS = 1_000;
export const MAX_TOTAL_CHARS = 8_000;

const message = z
  .object({
    role: z.enum(["user", "assistant"]),
    content: z
      .string()
      .min(1, "A message cannot be empty.")
      .max(MAX_MESSAGE_CHARS, `Please keep messages under ${MAX_MESSAGE_CHARS} characters.`),
  })
  .strict();

export const chatRequestSchema = z
  .object({
    messages: z
      .array(message)
      .min(1, "Send at least one message.")
      .max(MAX_MESSAGES, "This conversation is too long. Please start a new one.")
      .refine(
        (messages) => messages.at(-1)?.role === "user",
        "The last message must be from the visitor.",
      )
      .refine(
        (messages) => messages.reduce((n, m) => n + m.content.length, 0) <= MAX_TOTAL_CHARS,
        "This conversation is too long. Please start a new one.",
      ),
  })
  .strict();

export type ChatRequest = z.infer<typeof chatRequestSchema>;
