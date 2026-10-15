import type { Dictionary } from "@/i18n";

interface QuoteBannerProps {
  dict: Dictionary;
}

export default function QuoteBanner({ dict }: QuoteBannerProps) {
  const t = dict.quote;

  return (
    <section id="stories" className="bg-t-bg-alt border-y border-t-border">
      <div className="max-w-[1400px] mx-auto px-6 lg:px-10">
        <div className="flex flex-col md:flex-row items-center gap-8 md:gap-12 py-9 md:py-11">
          {/* Signature */}
          <div className="flex-shrink-0">
            <span className="font-display italic text-t-text text-[48px] font-light tracking-wide leading-none">
              Norbert
            </span>
          </div>

          {/* Divider */}
          <div className="hidden md:block w-px h-16 bg-t-border2 flex-shrink-0" />

          {/* Quote */}
          <blockquote className="flex-1 text-center">
            <p className="font-display italic text-t-text text-[18px] md:text-[21px] leading-[1.65] font-normal">
              &ldquo;{t.line1}
              <br className="hidden md:block" /> {t.line2}&rdquo;
            </p>
          </blockquote>

          {/* Attribution */}
          <div className="flex-shrink-0 text-right hidden md:block">
            <p className="font-sans text-[11px] tracking-[0.15em] uppercase text-t-text font-medium mb-1.5">
              {t.attribution}
            </p>
            <p className="font-sans text-[10px] text-t-muted tracking-wide">
              {t.role}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
