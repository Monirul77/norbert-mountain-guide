import Link from "next/link";

interface StatCardProps {
  label: string;
  value: number | string;
  sub?: string;
  href?: string;
  /** Draws attention to a number that means there is something to do. */
  emphasis?: boolean;
}

export default function StatCard({ label, value, sub, href, emphasis }: StatCardProps) {
  const body = (
    <>
      <p className="font-sans text-[10px] tracking-[0.18em] uppercase text-t-muted">{label}</p>
      <p
        className={`mt-3 font-serif text-[30px] leading-none ${
          emphasis && value !== 0 ? "text-t-accent" : "text-t-text"
        }`}
      >
        {value}
      </p>
      {sub && <p className="mt-2 font-sans text-[11.5px] text-t-muted">{sub}</p>}
    </>
  );

  const className =
    "block border border-t-border bg-t-card px-5 py-5 transition-colors duration-200";

  if (href) {
    return (
      <Link href={href} className={`${className} hover:border-t-accent`}>
        {body}
      </Link>
    );
  }

  return <div className={className}>{body}</div>;
}
