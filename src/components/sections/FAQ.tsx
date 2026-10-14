"use client";

import { useState } from "react";
import type { FAQItem } from "@/types";
import type { Dictionary } from "@/i18n";

interface FAQProps {
  items: FAQItem[];
  t: Dictionary["faq"];
}

function FAQRow({ item, index }: { item: FAQItem; index: number }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="border-b border-t-border last:border-b-0">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-start justify-between gap-6 py-6 text-left group"
        aria-expanded={open}
      >
        <div className="flex items-start gap-5">
          <span className="font-sans text-[11px] text-t-accent tracking-wider mt-0.5 flex-shrink-0">
            {String(index + 1).padStart(2, "0")}
          </span>
          <span className="font-serif text-t-text text-[17px] md:text-[19px] font-medium leading-snug group-hover:text-t-accent transition-colors duration-200">
            {item.question}
          </span>
        </div>

        {/* +/− icon */}
        <span className="flex-shrink-0 w-6 h-6 flex items-center justify-center border border-t-border rounded-full text-t-muted group-hover:border-t-accent group-hover:text-t-accent transition-all duration-200 mt-0.5">
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            {open
              ? <line x1="1" y1="5" x2="9" y2="5" />
              : <><line x1="5" y1="1" x2="5" y2="9" /><line x1="1" y1="5" x2="9" y2="5" /></>
            }
          </svg>
        </span>
      </button>

      {/* Answer panel — CSS transition */}
      <div
        className="overflow-hidden transition-all duration-350 ease-in-out"
        style={{ maxHeight: open ? "500px" : "0px" }}
      >
        <p className="font-sans text-t-muted text-[13.5px] leading-[1.9] pb-7 pl-11 max-w-[660px]">
          {item.answer}
        </p>
      </div>
    </div>
  );
}

export default function FAQ({ items, t }: FAQProps) {
  return (
    <section className="bg-t-bg-alt border-t border-t-border py-14 lg:py-20">
      <div className="max-w-[1400px] mx-auto px-6 lg:px-10">
        <div className="flex flex-col lg:flex-row gap-12 lg:gap-20">
          {/* Left heading */}
          <div className="lg:w-[260px] flex-shrink-0">
            <p className="font-sans text-[10px] tracking-[0.24em] uppercase text-t-accent mb-5">
              {t.eyebrow}
            </p>
            <h2 className="font-serif font-medium text-t-text leading-[1.1]"
                style={{ fontSize: "clamp(32px, 3vw, 46px)" }}>
              {t.headingLine1}
              <br />{t.headingLine2}
            </h2>
          </div>

          {/* Accordion */}
          <div className="flex-1">
            {items.map((item, i) => (
              <FAQRow key={item.id} item={item} index={i} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
