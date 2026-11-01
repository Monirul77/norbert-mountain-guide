import { Clock, Mail } from "lucide-react";
import { CONTACT_EMAIL } from "@/data/contact";
import { getGuestQuotes } from "@/data/testimonials";
import type { Dictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";

interface ContactAsideProps {
  locale: Locale;
  dict: Dictionary;
  showQuotes?: boolean;
}

export default function ContactAside({
  locale,
  dict,
  showQuotes = true,
}: ContactAsideProps) {
  const t = dict.forms.contact;
  const quotes = showQuotes ? getGuestQuotes(locale) : [];

  return (
    <aside className="flex flex-col gap-10 lg:pl-8 lg:border-l lg:border-t-border">
      <div>
        <p className="font-sans text-[11px] tracking-[0.14em] uppercase text-t-muted mb-4">
          {t.writeDirectly}
        </p>
        <a
          href={`mailto:${CONTACT_EMAIL}`}
          className="inline-flex items-center gap-2 font-sans text-[15px] text-t-text hover:text-t-accent transition-colors duration-200 break-all"
        >
          <Mail size={16} className="flex-shrink-0 text-t-accent" strokeWidth={1.5} />
          {CONTACT_EMAIL}
        </a>
        <p className="mt-3 flex items-start gap-2 font-sans text-[13px] text-t-muted leading-relaxed">
          <Clock size={14} className="flex-shrink-0 mt-0.5 text-t-accent" strokeWidth={1.5} />
          {t.replyPromise}
        </p>
      </div>

      {quotes.length > 0 && (
        <div>
          <p className="font-sans text-[11px] tracking-[0.14em] uppercase text-t-muted mb-5">
            {t.quotesHeading}
          </p>
          <ul className="flex flex-col gap-6">
            {quotes.map((quote) => (
              <li key={quote.id}>
                <blockquote className="font-display italic text-t-text text-[16px] leading-[1.6]">
                  &ldquo;{quote.quote}&rdquo;
                </blockquote>
                <p className="mt-2 font-sans text-[11px] tracking-[0.08em] uppercase text-t-muted">
                  {quote.attribution}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </aside>
  );
}
