import { Wind, AlertTriangle, Clock, Snowflake } from "lucide-react";
import DestinationMap from "@/components/ui/DestinationMap";
import type { WeatherCondition } from "@/types";

interface MountainConditionsProps {
  conditions: WeatherCondition[];
}

const avalancheColor: Record<WeatherCondition["avalanche"], string> = {
  Low:      "text-emerald-400",
  Moderate: "text-amber-400",
  High:     "text-orange-400",
  Extreme:  "text-red-400",
};

const avalancheDot: Record<WeatherCondition["avalanche"], string> = {
  Low:      "bg-emerald-400",
  Moderate: "bg-amber-400",
  High:     "bg-orange-400",
  Extreme:  "bg-red-400",
};

function ConditionCard({ condition }: { condition: WeatherCondition }) {
  return (
    <div className="condition-card flex-1 min-w-[260px] bg-white/5 border border-white/10 p-6 lg:p-8 hover:bg-white/8 transition-colors duration-300">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <h3 className="font-serif text-white text-[22px] font-medium">
          {condition.location}
        </h3>
        <span className="font-sans text-white text-[22px] font-light">
          {condition.temperature}
        </span>
      </div>

      {/* Stats grid */}
      <div className="space-y-3.5">
        <div className="flex items-start gap-3">
          <Snowflake size={14} className="text-t-accent flex-shrink-0 mt-0.5" strokeWidth={1.5} />
          <div>
            <p className="font-sans text-[10px] tracking-[0.14em] uppercase text-white/40 mb-0.5">Snow</p>
            <p className="font-sans text-[13px] text-white/80">{condition.snow}</p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <Wind size={14} className="text-t-accent flex-shrink-0 mt-0.5" strokeWidth={1.5} />
          <div>
            <p className="font-sans text-[10px] tracking-[0.14em] uppercase text-white/40 mb-0.5">Wind</p>
            <p className="font-sans text-[13px] text-white/80">{condition.wind}</p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <AlertTriangle size={14} className="text-t-accent flex-shrink-0 mt-0.5" strokeWidth={1.5} />
          <div>
            <p className="font-sans text-[10px] tracking-[0.14em] uppercase text-white/40 mb-0.5">Avalanche</p>
            <div className="flex items-center gap-2">
              <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${avalancheDot[condition.avalanche]}`} />
              <p className={`font-sans text-[13px] font-medium ${avalancheColor[condition.avalanche]}`}>
                {condition.avalanche}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center gap-1.5 mt-6 pt-5 border-t border-white/8">
        <Clock size={11} className="text-white/30" strokeWidth={1.5} />
        <p className="font-sans text-[10px] text-white/30 tracking-wide">
          Updated {condition.updated}
        </p>
      </div>
    </div>
  );
}

export default function MountainConditions({ conditions }: MountainConditionsProps) {
  return (
    <section className="section-invert invert-tone-a bg-t-dark py-14 lg:py-20">
      <div className="max-w-[1400px] mx-auto px-6 lg:px-10">
        {/* Section header */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 mb-12">
          <div className="anim-fade-left">
            <p className="font-sans text-[10px] tracking-[0.24em] uppercase text-t-accent mb-4">
              Mountain Conditions
            </p>
            <h2 className="font-serif font-medium text-white leading-[1.1]"
                style={{ fontSize: "clamp(32px, 3vw, 46px)" }}>
              Current Conditions
            </h2>
          </div>
          <p className="font-sans text-[12px] text-white/35 tracking-wide lg:text-right anim-fade-right">
            Updated regularly during the season
          </p>
        </div>

        {/* Cards */}
        <div className="flex flex-col md:flex-row gap-3">
          {conditions.map((condition) => (
            <ConditionCard key={condition.id} condition={condition} />
          ))}
        </div>

        {/* Where those conditions are — a schematic locator, not a live map. */}
        <div className="mt-3">
          <DestinationMap conditions={conditions} />
        </div>
      </div>
    </section>
  );
}
