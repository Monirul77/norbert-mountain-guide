"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { LogOut, Moon, Sun } from "lucide-react";

import { useAdminAuth } from "@/components/admin/AuthGate";
import { formatDateTime } from "@/lib/admin/formatDate";

/*
 * The chrome every admin page sits in. Deliberately not the public site's
 * Navbar/Footer: this tree has its own root layout, no language switcher and
 * no chat widget, and nothing here should ever be mistaken for a page a
 * visitor can reach.
 */

const NAV = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/stories", label: "Stories" },
  { href: "/admin/expeditions", label: "Expeditions" },
  { href: "/admin/journey-reports", label: "Journey reports" },
  { href: "/admin/registrations", label: "Registrations" },
  { href: "/admin/feedback", label: "Feedback" },
  { href: "/admin/skill-assessments", label: "Skill assessments" },
  { href: "/admin/waivers", label: "Waivers" },
  { href: "/admin/audit", label: "Audit log" },
];

/** The same manual `html.night` class the public site toggles — not Tailwind's `dark:`. */
function NightModeToggle() {
  const [night, setNight] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("nightMode") === "true";
    document.documentElement.classList.toggle("night", saved);
    // One-time sync of the persisted preference into local state on mount;
    // localStorage does not exist while the page is being prerendered. Same
    // shape, and the same suppression, as src/components/layout/Navbar.tsx.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNight(saved);
  }, []);

  return (
    <button
      type="button"
      aria-label={night ? "Switch to day mode" : "Switch to night mode"}
      onClick={() => {
        const next = !night;
        setNight(next);
        localStorage.setItem("nightMode", String(next));
        document.documentElement.classList.toggle("night", next);
      }}
      className="text-t-muted transition-colors duration-200 hover:text-t-accent"
    >
      {night ? <Sun size={15} /> : <Moon size={15} />}
    </button>
  );
}

interface AdminShellProps {
  title: string;
  blurb?: string;
  actions?: ReactNode;
  children: ReactNode;
}

export default function AdminShell({ title, blurb, actions, children }: AdminShellProps) {
  const pathname = usePathname();
  const { session, signOut } = useAdminAuth();

  return (
    <div className="min-h-screen bg-t-bg">
      <header className="border-b border-t-border bg-t-card">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-4 px-6 py-4">
          <Link href="/admin" className="font-serif text-[16px] text-t-text">
            Norbert <span className="text-t-accent">Admin</span>
          </Link>

          <div className="flex items-center gap-5">
            <NightModeToggle />
            {session && (
              <span
                className="hidden font-sans text-[11px] text-t-muted sm:inline"
                title={`Session ends ${formatDateTime(session.expiresAt)}`}
              >
                {session.username}
              </span>
            )}
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-2 font-sans text-[11px] tracking-[0.12em] uppercase text-t-muted transition-colors duration-200 hover:text-t-accent"
            >
              <LogOut size={14} />
              Sign out
            </button>
          </div>
        </div>

        <nav className="mx-auto max-w-[1400px] overflow-x-auto px-6">
          <ul className="flex gap-6">
            {NAV.map((item) => {
              const active =
                item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`-mb-px inline-block whitespace-nowrap border-b-2 py-3 font-sans text-[11.5px] tracking-[0.1em] uppercase transition-colors duration-200 ${
                      active
                        ? "border-t-accent text-t-accent"
                        : "border-transparent text-t-muted hover:text-t-text"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </header>

      <main className="mx-auto max-w-[1400px] px-6 py-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-[26px] leading-tight text-t-text">{title}</h1>
            {blurb && (
              <p className="mt-1.5 max-w-[70ch] font-sans text-[12.5px] leading-relaxed text-t-muted">
                {blurb}
              </p>
            )}
          </div>
          {actions}
        </div>

        {children}
      </main>
    </div>
  );
}
