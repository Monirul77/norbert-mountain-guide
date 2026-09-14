import { ShieldCheck, Siren, GraduationCap, Backpack, Gauge, Check } from "lucide-react";
import type { GuideInfoItem, DifficultyLevel } from "@/types";

interface GuideInformationProps {
  items: GuideInfoItem[];
  difficulty: DifficultyLevel[];
}

const iconMap: Record<
  string,
  React.ComponentType<{ size?: number; className?: string; strokeWidth?: number }>
> = {
  shield: ShieldCheck,
  siren: Siren,
  graduation: GraduationCap,
  backpack: Backpack,
};

const difficultyAccent: Record<DifficultyLevel["label"], string> = {
  Easy: "bg-emerald-400",
  Moderate: "bg-amber-400",
  Advanced: "bg-orange-400",
};

function InfoCard({ item }: { item: GuideInfoItem }) {
  const Icon = iconMap[item.icon] ?? ShieldCheck;
  return (
    <div className="flex flex-col bg-t-card p-6 lg:p-7 shadow-sm">
      <Icon size={24} className="text-t-accent mb-5" strokeWidth={1.5} />
      <h3 className="font-serif text-t-text text-[17px] font-medium mb-3 leading-snug">
        {item.title}
      </h3>
      <p className="font-sans text-t-muted text-[12.5px] leading-relaxed">
        {item.body}
      </p>

      {item.items && (
        <ul className="mt-4 space-y-2">
          {item.items.map((entry) => (
            <li
              key={entry}
              className="flex items-start gap-2 font-sans text-t-muted text-[12.5px] leading-relaxed"
            >
              <Check size={13} className="text-t-accent flex-shrink-0 mt-[3px]" strokeWidth={2} />
              {entry}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function GuideInformation({ items, difficulty }: GuideInformationProps) {
  return (
    <section
      id="preparation"
      className="bg-t-bg-alt border-t border-t-border py-14 lg:py-20"
    >
      <div className="max-w-[1400px] mx-auto px-6 lg:px-10">
        {/* Header */}
        <div className="flex flex-col lg:flex-row gap-8 lg:gap-20 mb-10">
          <div className="lg:w-[260px] flex-shrink-0 anim-fade-left">
            <p className="font-sans text-[10px] tracking-[0.24em] uppercase text-t-accent mb-4">
              Preparation
            </p>
            <h2
              className="font-serif font-medium text-t-text leading-[1.1]"
              style={{ fontSize: "clamp(28px, 2.4vw, 38px)" }}
            >
              Prepared for
              <br />
              the mountains.
            </h2>
          </div>
          <div className="flex-1 flex items-end">
            <p className="font-sans text-[13px] text-t-muted leading-relaxed max-w-[440px]">
              Safety and preparation sit quietly behind every trip. Here is how I
              stay ready — and how we get you ready — long before we reach the
              trailhead.
            </p>
          </div>
        </div>

        {/* Info cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-start">
          {items.map((item) => (
            <InfoCard key={item.id} item={item} />
          ))}
        </div>

        {/* Trip difficulty scale */}
        <div className="mt-3 bg-t-card shadow-sm p-6 lg:p-8">
          <div className="flex items-center gap-2.5 mb-6">
            <Gauge size={18} className="text-t-accent" strokeWidth={1.5} />
            <h3 className="font-serif text-t-text text-[18px] font-medium">
              Trip Difficulty Scale
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 lg:gap-8">
            {difficulty.map((level) => (
              <div key={level.id}>
                <div className="flex items-center gap-2.5 mb-2">
                  <span
                    className={`w-2 h-2 rounded-full flex-shrink-0 ${difficultyAccent[level.label]}`}
                  />
                  <p className="font-sans text-[12px] tracking-[0.14em] uppercase text-t-text font-medium">
                    {level.label}
                  </p>
                </div>
                <p className="font-sans text-t-muted text-[12.5px] leading-relaxed">
                  {level.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
