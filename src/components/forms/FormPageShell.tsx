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
  children: React.ReactNode;
}

/** Thin wrapper over PageShell for the standalone form pages. */
export default function FormPageShell({
  locale,
  dict,
  eyebrow,
  title,
  subtitle,
  children,
}: FormPageShellProps) {
  return (
    <PageShell
      locale={locale}
      dict={dict}
      eyebrow={eyebrow}
      title={title}
      subtitle={subtitle}
    >
      {children}
    </PageShell>
  );
}
