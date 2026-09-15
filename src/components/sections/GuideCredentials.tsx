import type { Credential } from "@/types";

interface GuideCredentialsProps {
  credentials: Credential[];
}

export default function GuideCredentials({ credentials }: GuideCredentialsProps) {
  const doubled = [...credentials, ...credentials];

  return (
    <section className="section-invert invert-tone-b bg-t-dark2 border-t border-white/8 py-14 lg:py-20 overflow-hidden">
      <div className="max-w-[1400px] mx-auto px-6 lg:px-10">
        <div className="flex flex-col lg:flex-row gap-12 lg:gap-20">

          {/* ── Left: context ── */}
          <div className="lg:w-[260px] flex-shrink-0">
            <p className="font-sans text-[10px] tracking-[0.24em] uppercase text-t-accent mb-4">
              Credentials
            </p>
            <h2
              className="font-serif font-medium text-white leading-[1.08]"
              style={{ fontSize: "clamp(30px, 2.8vw, 44px)" }}
            >
              Professional
              <br />
              Qualifications.
            </h2>

            <p className="font-sans text-[13px] text-white/40 leading-relaxed mt-5 max-w-[280px]">
              Every certification was earned through years of practice in the
              mountains — across Europe, Canada, and beyond.
            </p>

            {/* Stat */}
            <div className="mt-8 pt-8 border-t border-white/10 flex items-end gap-4">
              <div>
                <span className="font-display italic text-t-accent leading-none"
                      style={{ fontSize: "clamp(48px, 4vw, 64px)" }}>
                  {credentials.length}
                </span>
                <p className="font-sans text-[10px] tracking-[0.2em] uppercase text-white/30 mt-1">
                  Active Certifications
                </p>
              </div>
            </div>
          </div>

          {/* ── Right: numbered credential list ── */}
          <div className="flex-1">
            <div className="divide-y divide-white/8">
              {credentials.map((credential, i) => (
                <div
                  key={credential.id}
                  className="flex items-start gap-5 py-4 lg:py-5 group"
                >
                  <span className="font-sans text-[11px] tracking-[0.12em] text-t-accent flex-shrink-0 mt-1 w-6 text-right">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div className="h-px w-4 bg-white/15 flex-shrink-0 mt-[9px]" />
                  <p className="font-serif text-white text-[16px] md:text-[18px] leading-snug group-hover:text-t-accent transition-colors duration-250">
                    {credential.title}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Marquee strip ── */}
      <div className="marquee-container mt-12 py-4 border-y border-white/8">
        <div className="marquee-track">
          {doubled.map((credential, i) => (
            <div key={`${credential.id}-${i}`} className="flex items-center flex-shrink-0">
              <span className="font-sans text-[10.5px] tracking-[0.22em] uppercase text-white/45 whitespace-nowrap px-8 lg:px-12">
                {credential.title}
              </span>
              <span className="text-t-accent text-[8px] flex-shrink-0 opacity-40">◆</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
