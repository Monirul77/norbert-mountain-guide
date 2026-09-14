import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import type { Partner } from "@/types";

interface TrustedPartnersProps {
  partners: Partner[];
}

function PartnerCard({ partner }: { partner: Partner }) {
  return (
    <div className="partner-card flex flex-col bg-t-card p-6 lg:p-7 shadow-sm group hover:shadow-md hover:-translate-y-0.5 transition-all duration-300">
      {/* Logo — container+fill for reliable rendering */}
      <div className="relative h-12 w-40 mb-5 flex-shrink-0">
        <Image
          src={partner.logo}
          alt={`${partner.name} logo`}
          fill
          sizes="160px"
          className="object-contain object-left"
        />
      </div>

      <h3 className="font-serif text-t-text text-[17px] font-medium mb-3 leading-snug">
        {partner.name}
      </h3>

      <p className="font-sans text-t-muted text-[12.5px] leading-relaxed flex-1 mb-6">
        {partner.description}
      </p>

      <a
        href={partner.url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 font-sans text-[10px] tracking-[0.16em] uppercase text-t-text hover:text-t-accent transition-colors duration-200 group/link"
      >
        Visit
        <ArrowUpRight
          size={12}
          className="group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5 transition-transform duration-200"
        />
      </a>
    </div>
  );
}

export default function TrustedPartners({ partners }: TrustedPartnersProps) {
  return (
    <section className="bg-t-bg-alt py-14 lg:py-20">
      <div className="max-w-[1400px] mx-auto px-6 lg:px-10">
        {/* Header */}
        <div className="flex flex-col lg:flex-row gap-8 lg:gap-20 mb-10">
          <div className="lg:w-[260px] flex-shrink-0 anim-fade-left">
            <p className="font-sans text-[10px] tracking-[0.24em] uppercase text-t-accent mb-4">
              Trusted Partners
            </p>
            <h2
              className="font-serif font-medium text-t-text leading-[1.1]"
              style={{ fontSize: "clamp(28px, 2.4vw, 38px)" }}
            >
              Partners who
              <br />
              share our standards.
            </h2>
          </div>
          <div className="flex-1 flex items-end">
            <p className="font-sans text-[13px] text-t-muted leading-relaxed max-w-[400px]">
              Every partner was chosen for the same reason I choose my routes — uncompromising quality and shared values.
            </p>
          </div>
        </div>

        {/* 3-col grid on desktop, 2-col on tablet, 1-col on mobile */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {partners.map((partner) => (
            <PartnerCard key={partner.id} partner={partner} />
          ))}
        </div>
      </div>
    </section>
  );
}
