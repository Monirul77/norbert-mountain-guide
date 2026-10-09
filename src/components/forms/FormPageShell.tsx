"use client";

import PageShell from "@/components/layout/PageShell";

interface FormPageShellProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

/** Thin wrapper over PageShell for the standalone form pages. */
export default function FormPageShell({ eyebrow, title, subtitle, children }: FormPageShellProps) {
  return (
    <PageShell eyebrow={eyebrow} title={title} subtitle={subtitle}>
      {children}
    </PageShell>
  );
}
