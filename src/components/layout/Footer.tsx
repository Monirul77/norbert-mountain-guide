import Logo from "@/components/ui/Logo";
import { CONTACT_EMAIL } from "@/data/contact";
import { localePath, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";

interface FooterProps {
  locale: Locale;
  dict: Dictionary;
}

function InstagramIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
      <circle cx="12" cy="12" r="4"/>
      <circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" stroke="none"/>
    </svg>
  );
}
function MailIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="4" width="20" height="16" rx="2"/>
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
    </svg>
  );
}
function WhatsAppIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>
    </svg>
  );
}

export default function Footer({ locale, dict }: FooterProps) {
  return (
    <footer className="section-invert invert-tone-b bg-t-dark border-t border-white/10">
      <div className="max-w-[1400px] mx-auto px-6 lg:px-10">
        {/* Main footer row */}
        <div className="flex flex-col md:flex-row items-center justify-between py-10 md:py-12 gap-8">
          {/* Logo + tagline */}
          <div className="flex flex-col items-center md:items-start gap-2.5">
            <Logo alt={dict.common.logoAlt} heightClass="h-20 lg:h-24" />
            <span className="block text-white/40 font-sans text-[10px] tracking-widest uppercase">
              {dict.footer.tagline}
            </span>
          </div>

          {/* Social icons */}
          <div className="flex items-center gap-6">
            {[
              { label: dict.footer.instagram, href: localePath(locale, "/#connect"), icon: <InstagramIcon /> },
              { label: dict.footer.email,     href: `mailto:${CONTACT_EMAIL}`,       icon: <MailIcon /> },
              { label: dict.footer.whatsapp,  href: localePath(locale, "/#connect"), icon: <WhatsAppIcon /> },
            ].map((s) => (
              <a
                key={s.label}
                href={s.href}
                aria-label={s.label}
                className="text-white/40 hover:text-t-accent transition-colors duration-200"
              >
                {s.icon}
              </a>
            ))}
          </div>

          {/* Legal */}
          <div className="flex items-center gap-8">
            {[
              { label: dict.footer.privacy, href: localePath(locale, "/privacy") },
              { label: dict.footer.imprint, href: localePath(locale, "/imprint") },
            ].map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="text-white/35 hover:text-white/65 font-sans text-[11px] tracking-wide transition-colors duration-200"
              >
                {link.label}
              </a>
            ))}
          </div>
        </div>

        {/* Bottom micro-line */}
        <div className="border-t border-white/6 py-5 text-center">
          <p className="font-sans text-[10px] text-white/20 tracking-wider">
            {dict.footer.certified} &bull; {dict.map.regions.alps} &bull;{" "}
            {dict.map.regions.norway} &bull; {dict.map.regions.patagonia}
          </p>
        </div>
      </div>
    </footer>
  );
}
