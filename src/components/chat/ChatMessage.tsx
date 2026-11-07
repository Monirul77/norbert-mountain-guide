"use client";

import Link from "next/link";
import type { ChatTurn } from "@/hooks/useChat";
import { getJournalPostIds } from "@/data/journal";
import { getJourneyReportIds } from "@/data/journeys";
import { localePath, type Locale } from "@/i18n/config";

/*
 * Renders one turn.
 *
 * The assistant is instructed to link with bare site paths ("/register"), so
 * this turns those into real navigation. Only paths that actually exist are
 * linked — anything else stays plain text, which means a hallucinated route
 * renders inert rather than as a broken link.
 *
 * Those bare paths are always the English spelling, whatever language the
 * reply is in, so every one is run through `localePath` before it is shown.
 * The visible text is localised along with the href: a German reader sees
 * "/de/register" and lands there, rather than reading one path and being
 * taken to another.
 */
const SITE_ROUTES = [
  "/expeditions",
  "/journal",
  "/register",
  "/contact",
  "/feedback",
  "/skill-assessment",
  "/waiver",
  "/privacy",
  "/imprint",
  ...getJournalPostIds().map(
    (id) => `/journal/story?id=${encodeURIComponent(id)}`,
  ),
  ...getJourneyReportIds().map((id) => `/expeditions/${id}`),
] as const;

const HOMEPAGE_ANCHORS = [
  "/#approach",
  "/#expeditions",
  "/#stories",
  "/#journal",
  "/#preparation",
  "/#connect",
] as const;

/** Longest first, so "/#expeditions" is not matched as "/expeditions". */
const LINKABLE = [...HOMEPAGE_ANCHORS, ...SITE_ROUTES].sort((a, b) => b.length - a.length);

const TOKEN_PATTERN = new RegExp(
  `(https?://[^\\s)]+|${LINKABLE.map((p) => p.replace(/[/#]/g, "\\$&")).join("|")})`,
  "g",
);

const linkClass = "text-t-accent underline underline-offset-2 hover:text-t-accent-h";

function renderInline(text: string, keyPrefix: string, locale: Locale) {
  return text.split(TOKEN_PATTERN).map((part, i) => {
    const key = `${keyPrefix}-${i}`;

    if (part.startsWith("http")) {
      // Strip trailing sentence punctuation so "see https://x.com." works.
      const trimmed = part.replace(/[.,;:]+$/, "");
      const tail = part.slice(trimmed.length);
      return (
        <span key={key}>
          <a href={trimmed} target="_blank" rel="noopener noreferrer" className={linkClass}>
            {trimmed}
          </a>
          {tail}
        </span>
      );
    }

    if ((LINKABLE as readonly string[]).includes(part)) {
      const href = localePath(locale, part);
      return (
        <Link key={key} href={href} className={linkClass}>
          {href}
        </Link>
      );
    }

    return <span key={key}>{part}</span>;
  });
}

/** Renders the plain text and simple "- " bullet lists the assistant writes. */
function renderBody(content: string, locale: Locale) {
  const lines = content.split("\n");
  const blocks: React.ReactNode[] = [];
  let bullets: string[] = [];

  const flushBullets = () => {
    if (bullets.length === 0) return;
    const items = bullets;
    bullets = [];
    blocks.push(
      <ul key={`ul-${blocks.length}`} className="list-disc pl-4 space-y-1 my-1.5">
        {items.map((item, i) => (
          <li key={i}>{renderInline(item, `li-${blocks.length}-${i}`, locale)}</li>
        ))}
      </ul>,
    );
  };

  lines.forEach((line, i) => {
    const trimmed = line.trim();
    const bullet = /^[-*]\s+(.*)$/.exec(trimmed);

    if (bullet) {
      bullets.push(bullet[1]);
      return;
    }

    flushBullets();
    if (trimmed === "") return;
    blocks.push(
      <p key={`p-${i}`} className="my-1 first:mt-0 last:mb-0">
        {renderInline(trimmed, `p-${i}`, locale)}
      </p>,
    );
  });

  flushBullets();
  return blocks;
}

interface ChatMessageProps {
  locale: Locale;
  turn: ChatTurn;
  /** True while this turn is still being written, to show the caret. */
  isStreaming?: boolean;
}

export default function ChatMessage({ locale, turn, isStreaming }: ChatMessageProps) {
  const isUser = turn.role === "user";

  return (
    <div className={`anim-fade-up flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={[
          "max-w-[85%] font-sans text-[13.5px] leading-relaxed px-3.5 py-2.5 border",
          // A gold tint reads as the visitor's own voice in both themes, and
          // needs no night override because --c-accent is identical in both.
          isUser
            ? "bg-t-accent/10 border-t-accent/30 text-t-text"
            : "bg-t-card border-t-border text-t-text",
        ].join(" ")}
      >
        {renderBody(turn.content, locale)}
        {isStreaming && (
          <span
            aria-hidden="true"
            className="chat-caret inline-block w-[7px] h-[14px] -mb-[2px] ml-0.5 bg-t-accent"
          />
        )}
      </div>
    </div>
  );
}
