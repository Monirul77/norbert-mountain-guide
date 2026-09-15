import { ArrowRight, MessageCircle } from "lucide-react";
import Button from "@/components/ui/Button";

export default function CTA() {
  return (
    <section id="connect" className="section-invert invert-tone-b relative overflow-hidden py-24 lg:py-36">
      {/* Deep atmospheric layers */}
      <div className="cta-layer absolute inset-0 bg-[#0e1727]" />
      <div className="cta-layer absolute inset-0 bg-gradient-to-b from-t-dark2 via-t-dark to-[#0a121e]" />
      {/* Radial cool glow at center */}
      <div className="cta-layer absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_50%,_#1e3050_0%,_transparent_100%)]" />
      {/* Edge vignettes */}
      <div className="cta-layer absolute inset-0 bg-gradient-to-r from-t-dark/60 via-transparent to-t-dark/60" />

      {/* Content */}
      <div className="relative z-10 text-center px-6 max-w-[760px] mx-auto">
        <p className="anim-fade-up font-sans text-[10px] tracking-[0.28em] uppercase text-t-accent mb-6">
          Ready When You Are
        </p>

        <h2 className="anim-fade-up delay-1 font-serif font-medium text-white leading-[1.1] mb-12"
            style={{ fontSize: "clamp(36px, 5vw, 64px)" }}>
          Let&rsquo;s create something unforgettable.
        </h2>

        <div className="anim-fade-up delay-2 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Button variant="gold" size="lg" href="/register">
            Plan Your Adventure
            <ArrowRight size={13} />
          </Button>

          <Button variant="outline" size="lg" href="/feedback">
            Get in touch
            <MessageCircle size={13} />
          </Button>
        </div>
      </div>
    </section>
  );
}
