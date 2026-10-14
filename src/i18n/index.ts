import type { Locale } from "@/i18n/config";
import { en } from "@/i18n/dictionaries/en";
import { de } from "@/i18n/dictionaries/de";

/**
 * The shape every locale must provide. English is the source of truth: adding
 * a key there makes `de.ts` fail to compile until it is translated too.
 */
export type Dictionary = typeof en;

/** One `<select>` option — translated label, stable wire value. */
export interface SelectOption {
  value: string;
  label: string;
}

const dictionaries: Record<Locale, Dictionary> = { en, de };

/**
 * Strings for a locale. Plain synchronous lookup rather than a dynamic import:
 * the site is a static export, so both dictionaries are resolved at build time
 * and the pages that use them are pre-rendered.
 */
export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}

/**
 * Fills `{placeholder}` slots in a dictionary string.
 *
 * Keeping the substitution here — rather than concatenating around the
 * translation — lets a locale put the value wherever its grammar needs it.
 */
export function format(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}

export type { Locale };
