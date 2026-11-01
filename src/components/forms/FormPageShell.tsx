"use client";

import PageShell from "@/components/layout/PageShell";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";

interface FormPageShellProps {
  locale: Locale;
  dict: Dictionary;
  eyebrow: string;
  title: string;
  subtitle: string;
  /** Rendered above the form (e.g. the "what's this about?" switcher). */
  before?: React.ReactNode;
  /** Sidebar beside the form on wide screens; stacks below on small ones. */
  aside?: React.ReactNode;
  children: React.ReactNode;
}

/** Thin wrapper over PageShell for the standalone form pages. */
export default function FormPageShell({
  locale,
  dict,
  eyebrow,
  title,
  subtitle,
  before,
  aside,
  children,
}: FormPageShellProps) {
  return (
    <PageShell
      locale={locale}
      dict={dict}
      eyebrow={eyebrow}
      title={title}
      subtitle={subtitle}
      containerClass={aside ? "max-w-[1100px]" : "max-w-[720px]"}
    >
      <div
        className={
          aside
            ? "grid lg:grid-cols-[minmax(0,1fr)_minmax(240px,320px)] gap-12 lg:gap-16 items-start"
            : undefined
        }
      >
        <div>
          {before}
          {children}
        </div>
        {aside}
      </div>
    </PageShell>
  );
}
