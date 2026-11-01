"use client";

import Link from "next/link";
import type { Dictionary } from "@/i18n";
import { localePath, type Locale } from "@/i18n/config";

export type ContactIntent = "enquiry" | "feedback";

interface ContactIntentSwitcherProps {
  locale: Locale;
  dict: Dictionary;
  intent: ContactIntent;
  /**
   * When set, switching stays on this page. Otherwise each option navigates
   * to the dedicated form URL so a bookmarked /register or /feedback still
   * has a way across.
   */
  onIntentChange?: (intent: ContactIntent) => void;
}

export default function ContactIntentSwitcher({
  locale,
  dict,
  intent,
  onIntentChange,
}: ContactIntentSwitcherProps) {
  const t = dict.forms.contact;
  const options: { id: ContactIntent; label: string; href: string }[] = [
    { id: "enquiry", label: t.intentEnquiry, href: localePath(locale, "/register") },
    { id: "feedback", label: t.intentFeedback, href: localePath(locale, "/feedback") },
  ];

  return (
    <fieldset className="mb-10">
      <legend className="font-sans text-[11px] tracking-[0.14em] uppercase text-t-muted mb-3">
        {t.intentLabel}
      </legend>
      <div className="grid grid-cols-1 sm:grid-cols-2 border border-t-border">
        {options.map((option) => {
          const selected = option.id === intent;
          const className = [
            "px-4 py-3.5 font-sans text-[13px] leading-snug text-center transition-colors duration-200",
            selected
              ? "bg-t-accent text-white"
              : "bg-t-card text-t-text hover:bg-t-bg-alt",
          ].join(" ");

          if (onIntentChange) {
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={selected}
                className={`${className} cursor-pointer`}
                onClick={() => onIntentChange(option.id)}
              >
                {option.label}
              </button>
            );
          }

          return (
            <Link
              key={option.id}
              href={option.href}
              aria-current={selected ? "page" : undefined}
              className={className}
            >
              {option.label}
            </Link>
          );
        })}
      </div>
    </fieldset>
  );
}
