"use client";

import { X } from "lucide-react";
import type { ReactNode } from "react";

interface DetailPanelProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  loading?: boolean;
  error?: string | null;
  children: ReactNode;
}

/**
 * The right-hand record view. A panel rather than its own route: the site is
 * a static export, so a `/admin/waivers/[id]` segment would need
 * `generateStaticParams` and therefore a build-time list of every record —
 * which is exactly the opposite of what this portal is for. Records are
 * addressed by query string instead.
 */
export default function DetailPanel({
  title,
  subtitle,
  onClose,
  loading,
  error,
  children,
}: DetailPanelProps) {
  return (
    <aside className="flex h-full flex-col border border-t-border bg-t-card">
      <header className="flex items-start justify-between gap-4 border-b border-t-border px-5 py-4">
        <div className="min-w-0">
          <h2 className="truncate font-serif text-[18px] text-t-text">{title}</h2>
          {subtitle && (
            <p className="mt-1 truncate font-mono text-[11px] text-t-muted">{subtitle}</p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close record"
          className="shrink-0 text-t-muted transition-colors duration-200 hover:text-t-accent"
        >
          <X size={18} />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-5 py-5">
        {loading && <p className="font-sans text-[12.5px] text-t-muted">Loading…</p>}
        {error && <p className="font-sans text-[12.5px] text-red-400">{error}</p>}
        {!loading && !error && children}
      </div>
    </aside>
  );
}

/** One label/value row. The label column is fixed so values line up. */
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,9rem)_1fr] gap-3 border-b border-t-border/60 py-2.5">
      <dt className="font-sans text-[10.5px] tracking-[0.12em] uppercase text-t-muted">
        {label}
      </dt>
      <dd className="min-w-0 break-words font-sans text-[12.5px] text-t-text">
        {children === null || children === undefined || children === "" ? (
          <span className="text-t-muted">—</span>
        ) : (
          children
        )}
      </dd>
    </div>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-6 last:mb-0">
      <h3 className="mb-2 font-sans text-[10px] tracking-[0.2em] uppercase text-t-accent">
        {title}
      </h3>
      <dl>{children}</dl>
    </section>
  );
}

/** Free text a visitor wrote, kept readable rather than squeezed into a row. */
export function Prose({ value }: { value: string | null }) {
  if (!value) return <p className="font-sans text-[12.5px] text-t-muted">—</p>;
  return (
    <p className="whitespace-pre-wrap font-sans text-[12.5px] leading-relaxed text-t-text">
      {value}
    </p>
  );
}
