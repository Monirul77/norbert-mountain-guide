import Image from "next/image";
import { Clock, Users } from "lucide-react";
import type { Expedition } from "@/types";

interface ExpeditionCardProps {
  expedition: Expedition;
}

export default function ExpeditionCard({ expedition }: ExpeditionCardProps) {
  return (
    <div className="relative flex-shrink-0 w-[210px] h-[310px] overflow-hidden cursor-pointer group">
      <div className="absolute inset-0 transition-transform duration-500 ease-out group-hover:scale-[1.06]">
        <Image
          src={expedition.image}
          alt={expedition.alt}
          fill
          loading="lazy"
          className="object-cover object-center"
          sizes="210px"
        />
      </div>

      {/* Gradient */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/10" />

      {/* Content */}
      <div className="absolute inset-0 flex flex-col justify-end p-5">
        <p className="text-[10px] text-t-accent tracking-[0.16em] uppercase font-sans mb-1.5">
          {expedition.region}
        </p>
        <h3 className="text-white font-serif text-[19px] font-medium leading-tight mb-3.5">
          {expedition.title}
        </h3>
        <div className="flex items-center gap-3.5">
          <span className="flex items-center gap-1.5 text-white/65 text-[10.5px] font-sans">
            <Clock size={10} className="flex-shrink-0" />
            {expedition.days} Days
          </span>
          <span className="flex items-center gap-1.5 text-white/65 text-[10.5px] font-sans">
            <Users size={10} className="flex-shrink-0" />
            {expedition.difficulty}
          </span>
        </div>
      </div>
    </div>
  );
}
