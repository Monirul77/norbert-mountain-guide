import Image from "next/image";
import { ArrowRight, Play, Mountain, Heart, Leaf } from "lucide-react";
import Button from "@/components/ui/Button";

const trustItems = [
  {
    icon: Mountain,
    title: "Deep Knowledge",
    description: "Years in the mountains, in all conditions.",
  },
  {
    icon: Heart,
    title: "People First",
    description: "Your safety, growth and experience come first.",
  },
  {
    icon: Leaf,
    title: "Respect Nature",
    description: "We leave no trace and move with humility.",
  },
];

export default function Hero() {
  return (
    <section className="hero-section relative w-full min-h-screen overflow-hidden">
      {/* Background layers — styled via .hero-section in globals.css */}
      <div className="hero-bg-base absolute inset-0" />
      <div className="hero-bg-grad-1 absolute inset-0" />
      <div className="hero-bg-grad-2 absolute inset-0" />
      <div className="hero-bg-grad-3 absolute inset-0" />

      {/* Guide portrait */}
      <div className="absolute bottom-0 right-0 w-[52%] max-w-[680px] h-[100%] hidden md:block pointer-events-none">
        <Image
          src="/images/norbert-portrait.png"
          alt="Norbert, IFMGA Mountain Guide"
          fill
          preload
          className="object-cover object-top"
          sizes="(min-width: 1280px) 52vw, 60vw"
        />
        <div className="hero-portrait-blend-l absolute inset-0" />
        <div className="hero-portrait-blend-b absolute inset-0" />
        <div className="hero-portrait-blend-t absolute inset-0" />
      </div>

      {/* Content */}
      <div className="relative z-10 max-w-[1400px] mx-auto px-6 lg:px-10">
        <div className="flex min-h-screen items-center">
          <div className="w-full md:w-[46%] lg:w-[42%] pt-32 pb-20 flex flex-col justify-center">
            <p className="anim-fade-up delay-0 hero-text-muted font-sans text-[10px] tracking-[0.24em] uppercase mb-8">
              Guided by Experience. Inspired by Nature.
            </p>

            <h1
              className="anim-fade-up delay-1 hero-text-primary font-serif font-medium leading-[1.0] mb-5"
              style={{ fontSize: "clamp(52px, 6vw, 80px)" }}
            >
              Mountains
              <br />
              shape us.
            </h1>

            <p
              className="anim-fade-up delay-2 font-display italic text-t-accent leading-[1.2] mb-7"
              style={{ fontSize: "clamp(28px, 3.2vw, 44px)" }}
            >
              I&rsquo;m here to guide
              <br />
              your journey.
            </p>

            <p className="anim-fade-up delay-3 hero-text-secondary font-sans text-[13.5px] leading-[1.85] mb-10 max-w-[320px]">
              I believe in small groups, real connections and experiences that
              stay with you long after the mountain is behind us.
            </p>

            <div className="anim-fade-up delay-4 flex flex-wrap items-center gap-5">
              <Button variant="gold" size="md" href="#connect">
                Plan Your Adventure
                <ArrowRight size={12} />
              </Button>

              <a
                href="#approach"
                className="hero-story-link flex items-center gap-3 transition-colors duration-200 group"
              >
                <span className="hero-story-ring flex items-center justify-center w-9 h-9 rounded-full border transition-colors duration-200">
                  <Play size={10} fill="currentColor" className="ml-0.5" />
                </span>
                <span className="font-sans text-[12px] tracking-wide">My Story</span>
              </a>
            </div>
          </div>

          {/* Trust indicators */}
          <div className="hero-trust-panel hidden xl:flex flex-col gap-7 absolute right-10 top-1/2 -translate-y-1/2">
            {trustItems.map((item, i) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="anim-fade-right flex items-start gap-4 max-w-[200px]"
                  style={{ animationDelay: `${0.5 + i * 0.13}s` }}
                >
                  <Icon
                    size={22}
                    className="text-t-accent flex-shrink-0 mt-0.5"
                    strokeWidth={1.5}
                  />
                  <div>
                    <p className="hero-trust-title text-[13px] font-sans font-medium tracking-wide mb-1">
                      {item.title}
                    </p>
                    <p className="hero-trust-desc text-[11px] font-sans leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
