"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { localePath, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";

interface PageShellProps {
  locale: Locale;
  dict: Dictionary;
  eyebrow: string;
  title: string;
  subtitle: string;
  /** Container width utility, shared by header + body for alignment */
  containerClass?: string;
  /** Optional note rendered above the body (e.g. sample-form disclaimer) */
  note?: React.ReactNode;
  /** Defaults to home. Article pages pass the index they came from. */
  backHref?: string;
  backLabel?: string;
  children: React.ReactNode;
}

/**
 * Shared chrome for standalone sub-pages (forms, expeditions index, journal
 * index, legal). A dark header band keeps the fixed white-text navbar legible.
 */
export default function PageShell({
  locale,
  dict,
  eyebrow,
  title,
  subtitle,
  containerClass = "max-w-[720px]",
  note,
  backHref,
  backLabel,
  children,
}: PageShellProps) {
  return (
    <main>
      <Navbar locale={locale} dict={dict} />

      <header className="section-invert invert-tone-a bg-t-dark pt-[148px] pb-16 lg:pb-20">
        <div className={`${containerClass} mx-auto px-6`}>
          <Link
            href={localePath(locale, backHref ?? "/")}
            className="inline-flex items-center gap-2 font-sans text-[11px] tracking-[0.14em] uppercase text-white/50 hover:text-t-accent transition-colors duration-200 mb-8"
          >
            <ArrowLeft size={13} />
            {backLabel ?? dict.common.backToHome}
          </Link>

          <p className="font-sans text-[10px] tracking-[0.24em] uppercase text-t-accent mb-5">
            {eyebrow}
          </p>
          <h1
            className="font-serif font-medium text-white leading-[1.1] mb-5"
            style={{ fontSize: "clamp(32px, 4vw, 52px)" }}
          >
            {title}
          </h1>
          <p className="font-sans text-[14px] text-white/60 leading-relaxed max-w-[520px]">
            {subtitle}
          </p>
        </div>
      </header>

      <div className="bg-t-bg py-14 lg:py-20">
        <div className={`${containerClass} mx-auto px-6`}>
          {note}
          {children}
        </div>
      </div>

      <Footer locale={locale} dict={dict} />
    </main>
  );
}
