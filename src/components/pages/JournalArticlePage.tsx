import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import PageShell from "@/components/layout/PageShell";
import ArticleBody from "@/components/ui/ArticleBody";
import { getJournalPost } from "@/data/journal";
import { format, getDictionary } from "@/i18n";
import { localePath, type Locale } from "@/i18n/config";

export default function JournalArticlePage({
  locale,
  id,
}: {
  locale: Locale;
  id: string;
}) {
  const dict = getDictionary(locale);
  const post = getJournalPost(locale, id);
  if (!post) notFound();

  const t = dict.journal;

  return (
    <PageShell
      locale={locale}
      dict={dict}
      eyebrow={post.tag}
      title={post.title}
      subtitle={post.excerpt}
      containerClass="max-w-[720px]"
      backHref="/journal"
      backLabel={t.backToJournal}
      note={
        post.sample ? (
          <p className="font-sans text-t-muted text-[12px] italic mb-10">{t.sampleNote}</p>
        ) : undefined
      }
    >
      <article>
        <div
          className={`relative h-[280px] overflow-hidden mb-8 ${
            post.image ? "" : `bg-gradient-to-br ${post.gradient}`
          }`}
        >
          {post.image && (
            <Image
              src={post.image}
              alt={post.alt ?? ""}
              fill
              priority
              className="object-cover object-center"
              sizes="720px"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
        </div>

        <p className="font-sans text-t-muted text-[11px] tracking-wide mb-10">
          {post.date} &bull; {format(t.readTime, { minutes: post.readTime })}
          {post.author ? ` · ${format(t.writtenBy, { name: post.author })}` : ""}
        </p>

        <ArticleBody lead={post.lead} sections={post.sections} takeaway={post.takeaway} />

        {post.author && (
          <p className="font-sans text-t-muted text-[12px] tracking-wide mt-12">
            {format(t.writtenBy, { name: post.author })}
          </p>
        )}

        {post.relatedJourneyId && (
          <Link
            href={localePath(locale, `/expeditions/${post.relatedJourneyId}`)}
            className="inline-flex items-center gap-2 font-sans text-[11px] tracking-[0.16em] uppercase text-t-text hover:text-t-accent transition-colors duration-200 mt-10 group"
          >
            {t.relatedJourney}
            <ArrowRight size={12} className="group-hover:translate-x-1 transition-transform duration-200" />
          </Link>
        )}
      </article>
    </PageShell>
  );
}
