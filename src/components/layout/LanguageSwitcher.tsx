"use client";

import { usePathname } from "next/navigation";
import {
  localeLabels,
  localeNames,
  localePath,
  locales,
  stripLocale,
  type Locale,
} from "@/i18n/config";

interface LanguageSwitcherProps {
  /** The locale the surrounding page is rendered in. */
  current: Locale;
  label: string;
  /** Extra classes for the wrapper, so the navbar and the drawer can differ. */
  className?: string;
}

/**
 * EN / DE switch.
 *
 * Each language is its own set of static pages under its own root layout, so
 * switching is a real navigation rather than a client-side state change —
 * plain `<a>` elements, which is also what makes the German page discoverable
 * by a crawler. The current path is preserved, so a visitor reading
 * `/expeditions` lands on `/de/expeditions` rather than back on the homepage.
 */
export default function LanguageSwitcher({
  current,
  label,
  className = "",
}: LanguageSwitcherProps) {
  const pathname = usePathname() ?? "/";
  const basePath = stripLocale(pathname);

  return (
    <div
      className={`flex items-center gap-1 font-sans text-[11px] tracking-wide ${className}`}
      role="group"
      aria-label={label}
    >
      {locales.map((locale, index) => (
        <span key={locale} className="flex items-center gap-1">
          {index > 0 && <span className="text-white/20 select-none">/</span>}
          <a
            href={localePath(locale, basePath)}
            hrefLang={locale}
            lang={locale}
            aria-current={locale === current ? "true" : undefined}
            title={localeNames[locale]}
            className={`transition-colors duration-200 ${
              locale === current
                ? "text-t-accent"
                : "text-white/55 hover:text-white"
            }`}
          >
            {localeLabels[locale]}
          </a>
        </span>
      ))}
    </div>
  );
}
