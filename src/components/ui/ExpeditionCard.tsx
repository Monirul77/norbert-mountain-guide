import Image from "next/image";
import Link from "next/link";
import { Clock, Users, CalendarDays } from "lucide-react";
import type { Expedition } from "@/types";
import { format, type Dictionary } from "@/i18n";

interface ExpeditionCardProps {
  expedition: Expedition;
  dict: Dictionary;
  href: string;
}

export default function ExpeditionCard({ expedition, dict, href }: ExpeditionCardProps) {
  // `region` and `difficulty` are language-neutral keys in the data, so both
  // are looked up here rather than carried translated. An unmapped key falls
  // back to the key itself instead of rendering blank.
  const region = dict.regions[expedition.region as keyof Dictionary["regions"]] ?? expedition.region;
  const difficulty = expedition.difficulty
    ? dict.difficulty[expedition.difficulty]
    : undefined;

  return (
    <Link href={href} className="relative flex-shrink-0 w-[210px] h-[310px] overflow-hidden cursor-pointer group">
      <div className="absolute inset-0 transition-transform duration-500 ease-out group-hover:scale-[1.06]">
        {expedition.image ? (
          <Image
            src={expedition.image}
            alt={expedition.alt ?? ""}
            fill
            loading="lazy"
            className="object-cover object-center"
            sizes="210px"
          />
        ) : (
          // No photograph supplied yet — same gradient stand-in the journal uses.
          <div
            className={`absolute inset-0 bg-gradient-to-br ${expedition.gradient ?? ""}`}
            aria-hidden="true"
          />
        )}
      </div>

      {/* Gradient */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/10" />

      {/* Content */}
      <div className="absolute inset-0 flex flex-col justify-end p-5">
        <p className="text-[10px] text-t-accent tracking-[0.16em] uppercase font-sans mb-1.5">
          {region}
        </p>
        <h3 className="text-white font-serif text-[19px] font-medium leading-tight mb-1.5">
          {expedition.title}
        </h3>

        {/* Event name and theme — only on a trip the guide has dated. */}
        {expedition.eventTitle && (
          <p className="text-white/85 font-sans text-[12px] leading-snug mb-1">
            {expedition.eventTitle}
          </p>
        )}
        {expedition.theme && (
          <p className="text-white/55 font-sans italic text-[10.5px] leading-snug mb-2.5">
            {expedition.theme}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 mt-2">
          {expedition.dates ? (
            <span className="flex items-center gap-1.5 text-white/65 text-[10.5px] font-sans">
              <CalendarDays size={10} className="flex-shrink-0" />
              {expedition.dates}
            </span>
          ) : (
            <>
              {expedition.days !== undefined && (
                <span className="flex items-center gap-1.5 text-white/65 text-[10.5px] font-sans">
                  <Clock size={10} className="flex-shrink-0" />
                  {format(dict.expeditionCard.days, { days: expedition.days })}
                </span>
              )}
              {difficulty && (
                <span className="flex items-center gap-1.5 text-white/65 text-[10.5px] font-sans">
                  <Users size={10} className="flex-shrink-0" />
                  {difficulty}
                </span>
              )}
            </>
          )}
        </div>
      </div>
    </Link>
  );
}
