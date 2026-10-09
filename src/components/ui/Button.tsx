import Link from "next/link";

interface ButtonProps {
  children: React.ReactNode;
  variant?: "gold" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
  href?: string;
  onClick?: () => void;
  className?: string;
  target?: string;
  rel?: string;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
}

export default function Button({
  children,
  variant = "gold",
  size = "md",
  href,
  onClick,
  className = "",
  target,
  rel,
  type,
  disabled,
}: ButtonProps) {
  const base =
    "inline-flex items-center gap-2 font-sans tracking-widest uppercase transition-all duration-300 cursor-pointer select-none disabled:opacity-50 disabled:cursor-not-allowed";

  const sizes = {
    sm: "text-[10px] px-5 py-2.5",
    md: "text-[11px] px-6 py-3",
    lg: "text-[11px] px-8 py-4",
  };

  const variants = {
    gold: "border border-t-accent text-t-accent hover:bg-t-accent hover:text-white",
    outline: "border border-white/50 text-white hover:border-white hover:bg-white/10",
    ghost: "text-t-accent hover:text-t-accent-h",
  };

  const cls = `${base} ${sizes[size]} ${variants[variant]} ${className}`;

  if (href) {
    // Internal route (e.g. "/register") → client-side navigation via next/link.
    // Same-page hashes ("#connect") and external/mailto links → plain anchor.
    const isInternalRoute = href.startsWith("/") && !href.startsWith("//");
    if (isInternalRoute) {
      return (
        <Link href={href} className={cls} target={target} rel={rel}>
          {children}
        </Link>
      );
    }
    return (
      <a href={href} className={cls} target={target} rel={rel}>
        {children}
      </a>
    );
  }

  return (
    <button onClick={onClick} className={cls} type={type ?? "button"} disabled={disabled}>
      {children}
    </button>
  );
}
