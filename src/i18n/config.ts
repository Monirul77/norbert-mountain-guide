/*
 * Locale configuration for the bilingual site.
 *
 * The site is a static export (`output: "export"` in next.config.ts), so there
 * is no proxy/middleware to detect a language and redirect. Instead every page
 * exists twice in the route tree: English on its original, unprefixed URLs and
 * German under `/de`. Nothing about the English URLs changed when German was
 * added, so existing links and bookmarks still resolve.
 *
 * Each language has its own root layout (`app/(en)` and `app/(de)`), which is
 * what lets the static HTML carry the correct `<html lang>` rather than
 * patching it on the client after hydration.
 */

export const locales = ["en", "de"] as const;

export type Locale = (typeof locales)[number];

/** The language served from the unprefixed routes. */
export const defaultLocale: Locale = "en";

/** Language name, written in its own language — for the switcher. */
export const localeNames: Record<Locale, string> = {
  en: "English",
  de: "Deutsch",
};

/** Two-letter switch label. */
export const localeLabels: Record<Locale, string> = {
  en: "EN",
  de: "DE",
};

/** URL prefix a locale's pages live under. The default locale has none. */
export function localePrefix(locale: Locale): string {
  return locale === defaultLocale ? "" : `/${locale}`;
}

/**
 * Rewrites an app-relative path for `locale`.
 *
 * Anything that is not a root-relative path — a bare hash (`#connect`), a
 * `mailto:` or an external URL — is returned untouched, so call sites can pass
 * every href through this without special-casing.
 */
export function localePath(locale: Locale, path: string): string {
  const prefix = localePrefix(locale);
  if (!prefix || !path.startsWith("/") || path.startsWith("//")) return path;
  if (path === "/") return prefix;
  // "/#approach" must become "/de#approach", not "/de/#approach": the exported
  // route is `/de`, and a trailing slash is a different path to a static host.
  if (path.startsWith("/#")) return `${prefix}${path.slice(1)}`;
  return `${prefix}${path}`;
}

/** The locale a pathname belongs to. */
export function localeFromPathname(pathname: string): Locale {
  for (const locale of locales) {
    if (locale === defaultLocale) continue;
    if (pathname === `/${locale}` || pathname.startsWith(`/${locale}/`)) return locale;
  }
  return defaultLocale;
}

/** Drops any locale prefix, giving the path as the default locale spells it. */
export function stripLocale(pathname: string): string {
  for (const locale of locales) {
    if (locale === defaultLocale) continue;
    if (pathname === `/${locale}`) return "/";
    if (pathname.startsWith(`/${locale}/`)) return pathname.slice(`/${locale}`.length);
  }
  return pathname;
}
