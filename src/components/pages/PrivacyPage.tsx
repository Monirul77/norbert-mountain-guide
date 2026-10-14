import PageShell from "@/components/layout/PageShell";
import { getDictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";

export default function PrivacyPage({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const t = dict.pages.privacy;

  return (
    <PageShell
      locale={locale}
      dict={dict}
      eyebrow={t.eyebrow}
      title={t.title}
      subtitle={t.subtitle}
    >
      <div className="flex flex-col gap-4 font-sans text-t-text/85 text-[14px] leading-[1.9]">
        <p className="text-t-muted text-[12px] italic">{t.placeholder}</p>
        <p>{t.usage}</p>
        <p>{t.pending}</p>
      </div>
    </PageShell>
  );
}
