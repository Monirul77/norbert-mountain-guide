import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import type { Resource } from "@/types";
import { format, type Dictionary } from "@/i18n";

interface UsefulResourcesProps {
  resources: Resource[];
  dict: Dictionary;
}

function ResourceCard({ resource, t }: { resource: Resource; t: Dictionary["resources"] }) {
  return (
    <div className="resource-card flex flex-col bg-t-card p-6 lg:p-7 shadow-sm group hover:shadow-md hover:-translate-y-0.5 transition-all duration-300">
      {/* Logo — container+fill avoids Next.js inline-style conflicts */}
      <div className="relative h-11 w-36 mb-5 flex-shrink-0">
        <Image
          src={resource.logo}
          alt={format(t.logoAlt, { name: resource.name })}
          fill
          sizes="144px"
          className="object-contain object-left"
        />
      </div>

      <p className="font-sans text-[9px] tracking-[0.18em] uppercase text-t-accent mb-2">
        {resource.category}
      </p>

      <h3 className="font-serif text-t-text text-[17px] font-medium mb-3 leading-snug">
        {resource.name}
      </h3>

      <p className="font-sans text-t-muted text-[12.5px] leading-relaxed flex-1 mb-6">
        {resource.description}
      </p>

      <a
        href={resource.url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 font-sans text-[10px] tracking-[0.16em] uppercase text-t-text hover:text-t-accent transition-colors duration-200 group/link"
      >
        {t.visit}
        <ArrowUpRight
          size={12}
          className="group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5 transition-transform duration-200"
        />
      </a>
    </div>
  );
}

export default function UsefulResources({ resources, dict }: UsefulResourcesProps) {
  const t = dict.resources;

  return (
    <section className="bg-t-bg py-14 lg:py-20">
      <div className="max-w-[1400px] mx-auto px-6 lg:px-10">
        {/* Header */}
        <div className="flex flex-col lg:flex-row gap-8 lg:gap-20 mb-10">
          <div className="lg:w-[260px] flex-shrink-0 anim-fade-left">
            <p className="font-sans text-[10px] tracking-[0.24em] uppercase text-t-accent mb-4">
              {t.eyebrow}
            </p>
            <h2
              className="font-serif font-medium text-t-text leading-[1.1]"
              style={{ fontSize: "clamp(28px, 2.4vw, 38px)" }}
            >
              {t.headingLine1}
              <br />
              {t.headingLine2}
            </h2>
          </div>
          <div className="flex-1 flex items-end">
            <p className="font-sans text-[13px] text-t-muted leading-relaxed max-w-[400px]">
              {t.body}
            </p>
          </div>
        </div>

        {/* 3-col grid on desktop, 2-col on tablet, 1-col on mobile */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {resources.map((resource) => (
            <ResourceCard key={resource.id} resource={resource} t={t} />
          ))}
        </div>
      </div>
    </section>
  );
}
