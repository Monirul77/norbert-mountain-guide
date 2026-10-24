import PageShell from "@/components/layout/PageShell";
import { getDictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import { getTermsSections } from "@/data/terms";

export default function ImprintPage({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const t = dict.pages.imprint;

  return (
    <PageShell
      locale={locale}
      dict={dict}
      eyebrow={t.eyebrow}
      title={t.title}
      subtitle={t.subtitle}
    >
      {/* General Terms and Conditions — final content supplied by the client */}
      <div>
        <h2 className="font-serif text-t-text text-[22px] font-medium mb-6">
          {t.termsHeading}
        </h2>
        <div className="flex flex-col gap-8 font-sans text-t-text/80 text-[13.5px] leading-[1.85]">
          {getTermsSections(locale).map((section) => (
            <section key={section.id}>
              <h3 className="font-serif text-t-text text-[15px] font-medium mb-2">
                {section.heading}
              </h3>
              <p>{section.body[0]}</p>
              {section.list && (
                <ul className="list-disc pl-5 my-3 flex flex-col gap-1">
                  {section.list.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              )}
              {section.body.slice(1).map((paragraph, i) => (
                <p key={i} className="mt-3">
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
        </div>
      </div>
    </PageShell>
  );
}
