"use client";

import PageShell from "@/components/layout/PageShell";

interface FormPageShellProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

/**
 * Thin wrapper over PageShell for the standalone form pages — adds the honest
 * "sample form, not connected" disclaimer above the form body.
 */
export default function FormPageShell({ eyebrow, title, subtitle, children }: FormPageShellProps) {
  return (
    <PageShell
      eyebrow={eyebrow}
      title={title}
      subtitle={subtitle}
      note={
        <p className="font-sans text-[11px] text-t-muted leading-relaxed mb-10 border-l-2 border-t-accent/50 pl-4">
          This is a sample form. It is not yet connected to a backend, so nothing
          is sent or stored when you submit.
        </p>
      }
    >
      {children}
    </PageShell>
  );
}
