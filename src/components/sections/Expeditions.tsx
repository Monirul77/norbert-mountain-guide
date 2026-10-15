import Link from "next/link";
import { ArrowRight } from "lucide-react";
import ExpeditionCard from "@/components/ui/ExpeditionCard";
import CardScroller from "@/components/ui/CardScroller";
import type { Expedition } from "@/types";
import { localePath, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";

interface ExpeditionsProps {
  expeditions: Expedition[];
  locale: Locale;
  dict: Dictionary;
}

export default function Expeditions({ expeditions, locale, dict }: ExpeditionsProps) {
  const t = dict.expeditions;

  return (
    <section id="expeditions" className="bg-t-bg py-14 lg:py-20 overflow-hidden">
      <div className="max-w-[1400px] mx-auto px-6 lg:px-10">
        <div className="flex flex-col lg:flex-row gap-10 lg:gap-20">
          {/* Left */}
          <div className="lg:w-[260px] flex-shrink-0 flex flex-col justify-between anim-fade-left">
            <div>
              <p className="font-sans text-[10px] tracking-[0.24em] uppercase text-t-accent mb-5">
                {t.eyebrow}
              </p>
              <h2 className="font-serif font-medium text-t-text leading-[1.1] mb-5"
                  style={{ fontSize: "clamp(32px, 3vw, 46px)" }}>
                {t.headingLine1}
                <br />{t.headingLine2}
              </h2>
              <p className="font-sans text-[13px] text-t-muted leading-relaxed mb-8">
                {t.body}
              </p>
            </div>

            <Link
              href={localePath(locale, "/expeditions")}
              className="inline-flex items-center gap-2 font-sans text-[11px] tracking-[0.16em] uppercase text-t-text hover:text-t-accent transition-colors duration-200 group"
            >
              {t.exploreAll}
              <ArrowRight size={12} className="group-hover:translate-x-1 transition-transform duration-200" />
            </Link>
          </div>

          {/* Cards */}
          <CardScroller
            ariaLabel={t.scrollerLabel}
            ariaLabelBack={t.scrollerLabelBack}
            gapClassName="gap-4"
          >
            {expeditions.map((expedition) => (
              <ExpeditionCard key={expedition.id} expedition={expedition} dict={dict} />
            ))}
          </CardScroller>
        </div>
      </div>
    </section>
  );
}
