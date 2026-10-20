"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Menu, X, ShieldCheck } from "lucide-react";
import Button from "@/components/ui/Button";
import Logo from "@/components/ui/Logo";
import LanguageSwitcher from "@/components/layout/LanguageSwitcher";
import { API_BASE_URL } from "@/lib/apiBase";
import { localePath, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";

/**
 * Where the admin portal actually lives.
 *
 * An absolute URL on the backend origin, not a relative `/admin`, because the
 * portal is served by the Fastify backend rather than by this static site —
 * that is what keeps its session cookie first-party and `SameSite=Strict`.
 * `scripts/strip-admin-export.mjs` deletes the admin pages from this site's
 * export precisely so no second copy exists here, so a relative link would
 * land on this site's 404.
 *
 * Reuses `API_BASE_URL` because the API and the portal share that origin by
 * design; it is inlined at build time, so this follows whatever
 * `NEXT_PUBLIC_API_URL` the deploy was built with.
 */
const ADMIN_PORTAL_URL = `${API_BASE_URL}/admin`;

interface NavbarProps {
  locale: Locale;
  dict: Dictionary;
}

function MoonIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </svg>
  );
}

export default function Navbar({ locale, dict }: NavbarProps) {
  const [scrolled, setScrolled]       = useState(false);
  const [mobileOpen, setMobileOpen]   = useState(false);
  const [nightMode, setNightMode]     = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem("nightMode") === "true";
    if (saved) document.documentElement.classList.add("night");
    // One-time sync of the persisted theme preference into local state on mount.
    // localStorage is unavailable during SSR, so this must run client-side here.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNightMode(saved);
  }, []);

  const toggleNight = () => {
    const next = !nightMode;
    setNightMode(next);
    localStorage.setItem("nightMode", String(next));
    document.documentElement.classList.add("theme-switch");
    document.documentElement.classList.toggle("night", next);
    setTimeout(() => document.documentElement.classList.remove("theme-switch"), 420);
  };

  return (
    <header
      className={`site-header fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled ? "is-scrolled bg-t-dark/95 backdrop-blur-md shadow-lg" : "bg-transparent"
      }`}
    >
      <div className="max-w-[1400px] mx-auto px-6 lg:px-10">
        <div className="flex items-center justify-between h-[92px]">

          {/* Logo */}
          <Link
            href={localePath(locale, "/")}
            className="flex items-center flex-shrink-0"
            aria-label={dict.common.homeAriaLabel}
          >
            <Logo alt={dict.common.logoAlt} heightClass="h-16 lg:h-[72px]" preload />
          </Link>

          {/* Desktop nav */}
          <nav className="hidden lg:flex items-center gap-8">
            {dict.nav.items.map((item) => (
              <Link
                key={item.href}
                href={localePath(locale, item.href)}
                className="nav-link text-white/75 hover:text-white font-sans text-[12px] tracking-wide transition-colors duration-200"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-3">
            <LanguageSwitcher
              current={locale}
              label={dict.common.languageSwitcherLabel}
              className="nav-ctl"
            />

            {/* Day / Night toggle */}
            <button
              onClick={toggleNight}
              aria-label={nightMode ? dict.nav.switchToDay : dict.nav.switchToNight}
              title={nightMode ? dict.nav.dayMode : dict.nav.nightMode}
              className="nav-ctl text-white/55 hover:text-t-accent transition-colors duration-200 p-1.5"
            >
              {nightMode ? <SunIcon /> : <MoonIcon />}
            </button>

            <div className="hidden lg:block">
              <Button variant="gold" size="sm" href={localePath(locale, "/#connect")}>
                {dict.common.planYourAdventure}
              </Button>
            </div>

            {/* Menu button + the panel it opens, anchored to it at every width */}
            <div className="relative">
              <button
                className="nav-ctl text-white/70 hover:text-white transition-colors duration-200 p-1"
                onClick={() => setMobileOpen(!mobileOpen)}
                aria-label={dict.nav.toggleMenu}
                aria-expanded={mobileOpen}
              >
                {mobileOpen ? <X size={20} /> : <Menu size={20} />}
              </button>

              <div
                className={`nav-drawer absolute right-0 top-full mt-3 w-56 origin-top-right rounded-lg bg-t-dark/98 backdrop-blur-md border border-white/10 shadow-xl overflow-hidden transition-all duration-200 ease-out ${
                  mobileOpen ? "opacity-100 scale-100" : "opacity-0 scale-95 pointer-events-none"
                }`}
              >
                <div className="px-4 py-3 flex flex-col">
                  {dict.nav.items.map((item) => (
                    <Link
                      key={item.href}
                      href={localePath(locale, item.href)}
                      className="nav-link text-white/80 hover:text-white font-sans text-[13px] tracking-wide py-1.5 transition-colors"
                      onClick={() => setMobileOpen(false)}
                    >
                      {item.label}
                    </Link>
                  ))}
                  <div className="mt-2 pt-3 border-t border-white/10">
                    <Button variant="gold" size="sm" href="#connect">
                      {dict.common.planYourAdventure}
                    </Button>
                  </div>

                  {/*
                   * A plain <a>, not next/link: this leaves the static site
                   * for the backend origin, which client-side routing cannot
                   * do. Separated from the visitor links above so it reads as
                   * what it is — the guide's own entrance, not a page to
                   * browse.
                   */}
                  <div className="mt-3 pt-3 border-t border-white/10">
                    <a
                      href={ADMIN_PORTAL_URL}
                      className="inline-flex items-center gap-2 text-white/45 hover:text-t-accent font-sans text-[11.5px] tracking-wide transition-colors duration-200"
                      onClick={() => setMobileOpen(false)}
                    >
                      <ShieldCheck size={14} />
                      {dict.nav.adminLogin}
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
