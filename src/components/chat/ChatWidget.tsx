"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { AlertCircle, ArrowUp, MessageCircle, RotateCw, X } from "lucide-react";
import ChatMessage from "./ChatMessage";
import { useChat } from "@/hooks/useChat";

/*
 * The site assistant: a launcher pinned bottom-right and the panel it opens.
 *
 * Theming note: this uses only the `t-` tokens that globals.css gives an
 * `html.night` override (bg-t-card, bg-t-bg-alt, text-t-text, text-t-muted,
 * border-t-border), so both themes come for free with no JS theme detection.
 * Tailwind's `dark:` variant is deliberately NOT used anywhere here — this
 * project defines no `@custom-variant dark`, so `dark:` would follow the
 * operating system and desync from the site's own night toggle.
 *
 * z-index sits at 40: the navbar owns 50 and must stay above the panel.
 */

const OPENERS = [
  "Which expedition suits me?",
  "What gear do I need?",
  "How should I prepare?",
] as const;

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState("");

  const { turns, error, isStreaming, send, reset, maxLength } = useChat();

  const panelId = useId();
  const launcherRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => {
    setIsOpen(false);
    // Return focus to where it came from, or keyboard users are stranded at
    // the top of the document.
    launcherRef.current?.focus();
  }, []);

  // Esc closes from anywhere inside the panel.
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen, close]);

  // Move focus into the panel on open.
  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);

  // Follow the answer as it streams in.
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [turns]);

  const submit = useCallback(() => {
    const text = draft.trim();
    if (!text || isStreaming) return;
    setDraft("");
    void send(text);
  }, [draft, isStreaming, send]);

  const onKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter sends; Shift+Enter is a newline.
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  };

  const lastTurn = turns.at(-1);

  return (
    <>
      {/* ── Launcher ─────────────────────────────────────────── */}
      <button
        ref={launcherRef}
        type="button"
        onClick={() => (isOpen ? close() : setIsOpen(true))}
        aria-expanded={isOpen}
        aria-controls={panelId}
        aria-label={isOpen ? "Close the assistant" : "Ask about the expeditions"}
        className="chat-launcher fixed bottom-6 right-6 z-40 flex items-center justify-center w-14 h-14 rounded-full bg-t-dark text-t-accent border border-t-accent/40 shadow-lg transition-colors duration-200 hover:bg-t-dark2 hover:border-t-accent cursor-pointer"
      >
        {isOpen ? <X size={20} strokeWidth={1.5} /> : <MessageCircle size={20} strokeWidth={1.5} />}
      </button>

      {/* ── Panel ────────────────────────────────────────────── */}
      <div
        id={panelId}
        ref={panelRef}
        role="dialog"
        aria-modal="false"
        aria-label="Site assistant"
        // Kept mounted so the conversation survives closing and reopening.
        hidden={!isOpen}
        className="chat-panel fixed z-40 flex flex-col bg-t-bg-alt border border-t-border shadow-2xl bottom-24 right-4 left-4 sm:left-auto sm:right-6 sm:w-[380px] max-h-[min(560px,calc(100dvh-8rem))]"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-t-border bg-t-card">
          <div>
            <p className="font-sans text-[11px] tracking-[0.14em] uppercase text-t-accent">
              Ask the guide
            </p>
            <p className="font-sans text-[11px] text-t-muted mt-0.5">
              Answers from this site&rsquo;s own content
            </p>
          </div>
          <div className="flex items-center gap-1">
            {turns.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  reset();
                  setDraft("");
                  inputRef.current?.focus();
                }}
                aria-label="Start a new conversation"
                className="p-1.5 text-t-muted hover:text-t-accent transition-colors duration-200 cursor-pointer"
              >
                <RotateCw size={15} strokeWidth={1.5} />
              </button>
            )}
            <button
              type="button"
              onClick={close}
              aria-label="Close the assistant"
              className="p-1.5 text-t-muted hover:text-t-accent transition-colors duration-200 cursor-pointer"
            >
              <X size={16} strokeWidth={1.5} />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div
          ref={listRef}
          className="scrollbar-hide flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-3"
          aria-live="polite"
          aria-atomic="false"
        >
          {turns.length === 0 && (
            <div className="flex flex-col gap-3">
              <p className="font-sans text-[13.5px] leading-relaxed text-t-muted">
                Ask about the expeditions, the gear, or how to prepare. For
                dates, pricing and anything personal, Norbert answers directly
                through the enquiry form.
              </p>
              <div className="flex flex-col gap-2">
                {OPENERS.map((opener) => (
                  <button
                    key={opener}
                    type="button"
                    onClick={() => void send(opener)}
                    className="text-left font-sans text-[12.5px] text-t-text bg-t-card border border-t-border px-3 py-2 hover:border-t-accent transition-colors duration-200 cursor-pointer"
                  >
                    {opener}
                  </button>
                ))}
              </div>
            </div>
          )}

          {turns.map((turn) => (
            <ChatMessage
              key={turn.id}
              turn={turn}
              isStreaming={isStreaming && turn.id === lastTurn?.id && turn.role === "assistant"}
            />
          ))}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 border border-red-400/50 bg-red-400/5 text-red-400 px-3 py-2.5 font-sans text-[12.5px] leading-relaxed"
            >
              <AlertCircle size={15} strokeWidth={1.5} className="flex-shrink-0 mt-0.5" />
              {error}
            </div>
          )}
        </div>

        {/* Composer */}
        <div className="border-t border-t-border p-3 bg-t-card">
          <div className="flex items-end gap-2">
            <label htmlFor={`${panelId}-input`} className="sr-only">
              Your question
            </label>
            <textarea
              id={`${panelId}-input`}
              ref={inputRef}
              rows={1}
              value={draft}
              maxLength={maxLength}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Ask a question&hellip;"
              // Matches controlBase in src/components/forms/Fields.tsx.
              className="w-full resize-none bg-t-card border border-t-border text-t-text font-sans text-[13.5px] px-3 py-2.5 outline-none transition-colors duration-200 focus:border-t-accent placeholder:text-t-muted/60 max-h-28"
            />
            <button
              type="button"
              onClick={submit}
              disabled={!draft.trim() || isStreaming}
              aria-label="Send"
              className="flex-shrink-0 flex items-center justify-center w-9 h-9 border border-t-accent text-t-accent transition-colors duration-200 hover:bg-t-accent hover:text-white disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ArrowUp size={16} strokeWidth={1.5} />
            </button>
          </div>
          <p className="font-sans text-[10px] text-t-muted/70 mt-2 leading-relaxed">
            Automated assistant. It can be wrong &mdash; confirm anything that
            matters with Norbert.
          </p>
        </div>
      </div>
    </>
  );
}
