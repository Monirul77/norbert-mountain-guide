"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import PageShell from "@/components/layout/PageShell";
import JournalArticleContent from "@/components/pages/JournalArticleContent";
import { getDictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import { getPublicStory } from "@/lib/content";
import type { JournalPost } from "@/types";

export default function LiveJournalArticle({ locale }: { locale: Locale }) {
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  const [result, setResult] = useState<{
    id: string;
    post: JournalPost | null;
    state: "ready" | "error";
  } | null>(null);
  const dict = getDictionary(locale);

  useEffect(() => {
    let active = true;
    if (!id) return;

    getPublicStory(id, locale)
      .then((story) => {
        if (!active) return;
        setResult({ id, post: story, state: "ready" });
      })
      .catch((error: unknown) => {
        console.error("Could not load the published story from the content API.", error);
        if (active) setResult({ id, post: null, state: "error" });
      });

    return () => {
      active = false;
    };
  }, [id, locale]);

  const currentResult = result?.id === id ? result : null;
  const post = currentResult?.post ?? null;
  const state = id ? currentResult?.state ?? "loading" : "ready";

  if (post) return <JournalArticleContent locale={locale} post={post} />;

  return (
    <PageShell
      locale={locale}
      dict={dict}
      eyebrow={dict.pages.journal.eyebrow}
      title={
        state === "loading"
          ? dict.pages.journal.loadingStory
          : dict.pages.journal.storyNotFound
      }
      subtitle=""
      backHref="/journal"
      backLabel={dict.journal.backToJournal}
    >
      {state === "error" && (
        <p className="font-sans text-t-muted text-[14px]">
          {dict.pages.journal.storyLoadError}
        </p>
      )}
    </PageShell>
  );
}
