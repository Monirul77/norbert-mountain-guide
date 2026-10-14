"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChatError, streamChat, type ChatMessage } from "@/lib/chat";

/** Mirrors the backend cap in backend/src/modules/chat/chat.schema.ts. */
const MAX_MESSAGE_CHARS = 1000;

export interface ChatTurn extends ChatMessage {
  id: string;
}

export type ChatStatus = "idle" | "streaming" | "error";

/**
 * Drives one conversation with the assistant.
 *
 * The reply is appended to the last assistant turn as chunks arrive, so the
 * answer types itself into place rather than appearing all at once.
 */
export function useChat() {
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [status, setStatus] = useState<ChatStatus>("idle");
  const [error, setError] = useState<string | undefined>();

  const abortRef = useRef<AbortController | null>(null);

  // Abort an in-flight answer if the widget unmounts, so a closed tab does
  // not leave the backend generating tokens nobody will read.
  useEffect(() => () => abortRef.current?.abort(), []);

  const send = useCallback(
    async (rawInput: string) => {
      const content = rawInput.trim().slice(0, MAX_MESSAGE_CHARS);
      if (!content || status === "streaming") return;

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      const userTurn: ChatTurn = { id: crypto.randomUUID(), role: "user", content };
      const replyId = crypto.randomUUID();

      // Capture the history to send before React state updates, so the
      // request carries exactly the turns the visitor can see.
      const history: ChatMessage[] = [
        ...turns.map(({ role, content: c }) => ({ role, content: c })),
        { role: "user", content },
      ];

      setTurns((prev) => [...prev, userTurn, { id: replyId, role: "assistant", content: "" }]);
      setStatus("streaming");
      setError(undefined);

      try {
        for await (const chunk of streamChat(history, controller.signal)) {
          setTurns((prev) =>
            prev.map((t) => (t.id === replyId ? { ...t, content: t.content + chunk } : t)),
          );
        }
        setStatus("idle");
      } catch (caught) {
        if (caught instanceof DOMException && caught.name === "AbortError") return;

        const message =
          caught instanceof ChatError
            ? caught.message
            : "Something went wrong. Please try again.";

        // Drop the empty placeholder so a failed turn does not leave a blank
        // bubble above the error.
        setTurns((prev) => prev.filter((t) => !(t.id === replyId && t.content === "")));
        setError(message);
        setStatus("error");
      }
    },
    [status, turns],
  );

  const reset = useCallback(() => {
    abortRef.current?.abort();
    setTurns([]);
    setStatus("idle");
    setError(undefined);
  }, []);

  return {
    turns,
    status,
    error,
    isStreaming: status === "streaming",
    send,
    reset,
    maxLength: MAX_MESSAGE_CHARS,
  };
}
