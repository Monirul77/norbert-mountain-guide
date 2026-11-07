import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import PageShell from "@/components/layout/PageShell";
import ArticleBody from "@/components/ui/ArticleBody";
import { getExpeditions } from "@/data/expeditions";
import { getJournalPost } from "@/data/journal";
import { getJourneyReport } from "@/data/journeys";
import { format, getDictionary } from "@/i18n";
import { localePath, type Locale } from "@/i18n/config";

export default function JourneyReportPage({
  locale,
  id,
}: {
  locale: Locale;
  id: string;
}) {
  const dict = getDictionary(locale);
  const expedition = getExpeditions(locale).find((item) => item.id === id);
  const report = getJourneyReport(locale, id);
  if (!expedition || !report) notFound();

  const story = report.relatedStoryId
    ? getJournalPost(locale, report.relatedStoryId)
    : undefined;
  const t = dict.pages.expeditions;
  const region = dict.regions[expedition.region as keyof typeof dict.regions] ?? expedition.region;
  const sections = story?.sections ?? report.sections ?? [];
  const takeaway = story?.takeaway ?? report.takeaway;
  const author = story?.author ?? report.author;
  const coverImage = expedition.image ?? story?.image;
  const coverAlt = expedition.alt ?? story?.alt ?? "";
  const coverGradient = expedition.gradient ?? story?.gradient ?? "";

  return (
    <PageShell
      locale={locale}
      dict={dict}
      eyebrow={region}
      title={expedition.title}
      subtitle={expedition.eventTitle ?? report.lead}
      containerClass="max-w-[760px]"
      backHref="/expeditions"
      backLabel={t.backToExpeditions}
      note={
        report.sample ? (
          <p className="font-sans text-t-muted text-[12px] italic mb-10">{t.sampleNote}</p>
        ) : undefined
      }
    >
      <article>
        <div
          className={`relative h-[300px] overflow-hidden mb-8 ${
            coverImage ? "" : `bg-gradient-to-br ${coverGradient}`
          }`}
        >
          {coverImage && (
            <Image
              src={coverImage}
              alt={coverAlt}
              fill
              priority
              className="object-cover object-center"
              sizes="760px"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
          {(expedition.theme || expedition.dates) && (
            <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-end justify-between gap-3">
              {expedition.theme && (
                <p className="font-sans italic text-white/80 text-[13px]">{expedition.theme}</p>
              )}
              {expedition.dates && (
                <p className="font-sans text-white/70 text-[11px] tracking-wide">{expedition.dates}</p>
              )}
              {expedition.days !== undefined && (
                <p className="font-sans text-white/70 text-[11px] tracking-wide">
                  {format(dict.expeditionCard.days, { days: expedition.days })}
                </p>
              )}
            </div>
          )}
        </div>

        <h2 className="font-sans text-[10px] tracking-[0.24em] uppercase text-t-accent mb-4">
          {t.factsHeading}
        </h2>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 mb-12 pb-10 border-b border-t-border">
          {report.facts.map((fact) => (
            <div key={fact.label}>
              <dt className="font-sans text-[10px] tracking-[0.16em] uppercase text-t-muted mb-1">
                {fact.label}
              </dt>
              <dd className="font-sans text-t-text text-[13.5px] leading-relaxed">{fact.value}</dd>
            </div>
          ))}
        </dl>

        <ArticleBody lead={report.lead} sections={sections} takeaway={takeaway} />

        {author && (
          <p className="font-sans text-t-muted text-[12px] tracking-wide mt-12">
            {format(dict.journal.writtenBy, { name: author })}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-x-8 gap-y-3 mt-12">
          <Link
            href={localePath(locale, "/contact")}
            className="inline-flex items-center gap-2 font-sans text-[11px] tracking-[0.16em] uppercase text-t-text hover:text-t-accent transition-colors duration-200 group"
          >
            {t.enquire}
            <ArrowRight size={12} className="group-hover:translate-x-1 transition-transform duration-200" />
          </Link>
          {story && (
            <Link
              href={localePath(
                locale,
                `/journal/story?id=${encodeURIComponent(story.id)}`,
              )}
              className="inline-flex items-center gap-2 font-sans text-[11px] tracking-[0.16em] uppercase text-t-muted hover:text-t-accent transition-colors duration-200 group"
            >
              {t.relatedStory}
              <ArrowRight size={12} className="group-hover:translate-x-1 transition-transform duration-200" />
            </Link>
          )}
        </div>
      </article>
    </PageShell>
  );
}
