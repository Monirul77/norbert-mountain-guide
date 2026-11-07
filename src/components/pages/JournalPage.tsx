"use client";

import Image from "next/image";
import Link from "next/link";
import PageShell from "@/components/layout/PageShell";
import { getJournalPosts } from "@/data/journal";
import { format, getDictionary } from "@/i18n";
import { localePath, type Locale } from "@/i18n/config";
import { usePublicStories } from "@/lib/usePublicStories";

export default function JournalPage({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const t = dict.pages.journal;
  const posts = usePublicStories(locale, getJournalPosts(locale));

  return (
    <PageShell
      locale={locale}
      dict={dict}
      eyebrow={t.eyebrow}
      title={t.title}
      subtitle={t.subtitle}
      containerClass="max-w-[760px]"
    >
      <div className="flex flex-col gap-12">
        {posts.map((post) => (
          <Link
            key={post.id}
            href={localePath(
              locale,
              `/journal/story?id=${encodeURIComponent(post.id)}`,
            )}
            className="group block"
          >
            <article>
              <div
                className={`relative h-[200px] overflow-hidden mb-6 ${
                  post.image ? "" : `bg-gradient-to-br ${post.gradient}`
                }`}
              >
                {post.image && (
                  <Image
                    src={post.image}
                    alt={post.alt ?? ""}
                    fill
                    loading="lazy"
                    className="object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    sizes="760px"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
                <span className="absolute bottom-4 left-4 bg-black/60 text-t-accent text-[9px] tracking-[0.16em] uppercase font-sans px-3 py-1">
                  {post.tag}
                </span>
              </div>

              <h2 className="font-serif text-t-text text-[26px] font-medium leading-snug mb-2 group-hover:text-t-accent transition-colors duration-300">
                {post.title}
              </h2>
              <p className="font-sans text-t-muted text-[11px] tracking-wide mb-4">
                {post.date} &bull; {format(dict.journal.readTime, { minutes: post.readTime })}
              </p>
              <p className="font-sans text-t-text/80 text-[14px] leading-[1.8] mb-4">
                {post.excerpt}
              </p>
              <p className="font-sans text-[11px] tracking-[0.16em] uppercase text-t-text group-hover:text-t-accent transition-colors duration-200">
                {dict.journal.readStory}
              </p>
            </article>
          </Link>
        ))}
      </div>
    </PageShell>
  );
}
