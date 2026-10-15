import type { Metadata } from "next";
import "./globals.css";
import { fontVariables } from "./fonts";
import { getDictionary } from "@/i18n";
import { defaultLocale, localeNames, localePath, locales } from "@/i18n/config";

/*
 * 404 for URLs that match no route at all.
 *
 * With two root layouts (`app/(en)` and `app/(de)`) there is no single layout
 * Next.js could compose a 404 from, so this file supplies the whole document
 * itself — including `<html>`, the global stylesheet and the fonts. See
 * next/dist/docs/01-app/03-api-reference/03-file-conventions/not-found.md.
 *
 * It is deliberately bilingual rather than guessing: an unmatched URL says
 * nothing about which language the visitor wanted, and a static export has no
 * server to read `Accept-Language`.
 */

export const metadata: Metadata = {
  title: "404 — Norb.Rocks",
};

export default function GlobalNotFound() {
  return (
    <html lang={defaultLocale} className={fontVariables}>
      <body className="antialiased">
        <main className="bg-t-dark min-h-screen flex flex-col items-center justify-center gap-6 px-6 text-center">
          <p className="font-sans text-[10px] tracking-[0.24em] uppercase text-t-accent">
            404
          </p>
          <h1
            className="font-serif font-medium text-white leading-[1.1]"
            style={{ fontSize: "clamp(28px, 4vw, 44px)" }}
          >
            This page could not be found.
          </h1>
          <div className="flex items-center gap-5">
            {locales.map((locale) => (
              <a
                key={locale}
                href={localePath(locale, "/")}
                hrefLang={locale}
                lang={locale}
                className="font-sans text-[11px] tracking-[0.16em] uppercase text-white/60 hover:text-t-accent transition-colors duration-200"
              >
                {getDictionary(locale).common.backToHome} ({localeNames[locale]})
              </a>
            ))}
          </div>
        </main>
      </body>
    </html>
  );
}
