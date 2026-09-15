import ValueCard from "@/components/ui/ValueCard";
import type { Value } from "@/types";

interface PhilosophyProps {
  values: Value[];
}

export default function Philosophy({ values }: PhilosophyProps) {
  return (
    <section id="approach" className="section-invert invert-tone-a bg-t-dark2 py-14 lg:py-20">
      <div className="max-w-[1400px] mx-auto px-6 lg:px-10">
        <div className="flex flex-col lg:flex-row gap-12 lg:gap-20">
          {/* Left heading */}
          <div className="lg:w-[260px] flex-shrink-0 anim-fade-left">
            <p className="font-sans text-[10px] tracking-[0.24em] uppercase text-t-accent mb-5">
              Beyond the Summit
            </p>
            <h2 className="font-serif font-medium text-white leading-[1.1]"
                style={{ fontSize: "clamp(34px, 3.2vw, 46px)" }}>
              It&rsquo;s not just
              <br />about the
              <br />peak.
            </h2>
          </div>

          {/* Value cards */}
          <div className="flex-1">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-0 lg:divide-x lg:divide-white/8">
              {values.map((value) => (
                <ValueCard key={value.id} value={value} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
