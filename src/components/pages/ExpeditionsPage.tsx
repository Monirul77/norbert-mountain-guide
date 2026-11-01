import PageShell from "@/components/layout/PageShell";
import ExpeditionCard from "@/components/ui/ExpeditionCard";
import { getExpeditions } from "@/data/expeditions";
import { getDictionary } from "@/i18n";
import { localePath, type Locale } from "@/i18n/config";

export default function ExpeditionsPage({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const t = dict.pages.expeditions;

  return (
    <PageShell
      locale={locale}
      dict={dict}
      eyebrow={t.eyebrow}
      title={t.title}
      subtitle={t.subtitle}
      containerClass="max-w-[1100px]"
    >
      <div className="flex flex-wrap gap-4">
        {getExpeditions(locale).map((expedition) => (
          <ExpeditionCard
            key={expedition.id}
            expedition={expedition}
            dict={dict}
            href={localePath(locale, `/expeditions/${expedition.id}`)}
          />
        ))}
      </div>
    </PageShell>
  );
}
