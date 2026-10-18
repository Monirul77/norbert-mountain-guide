interface EmptyStateProps {
  title: string;
  hint?: string;
}

/** Shown where a table would be, when a query matched nothing. */
export default function EmptyState({ title, hint }: EmptyStateProps) {
  return (
    <div className="border border-t-border bg-t-card px-6 py-16 text-center">
      <p className="font-serif text-[18px] text-t-text">{title}</p>
      {hint && (
        <p className="mt-2 font-sans text-[12.5px] leading-relaxed text-t-muted">{hint}</p>
      )}
    </div>
  );
}
