import type { GuestQuote } from "@/types";
import type { Locale } from "@/i18n/config";

/*
 * ─────────────────────────────────────────────────────────────
 * PAST-GUEST QUOTES
 * Add only quotes Norbert has supplied, with the attribution the
 * guest agreed to — in BOTH languages. Do not invent names, trips
 * or wording. The enquiry form renders this list as-is and hides
 * the block when it is empty.
 * ─────────────────────────────────────────────────────────────
 */
const en: GuestQuote[] = [];

const de: GuestQuote[] = [];

const quotes: Record<Locale, GuestQuote[]> = { en, de };

export function getGuestQuotes(locale: Locale): GuestQuote[] {
  return quotes[locale];
}
