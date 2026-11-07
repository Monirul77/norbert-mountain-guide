import { notFound } from "next/navigation";
import { getJournalPost } from "@/data/journal";
import type { Locale } from "@/i18n/config";
import JournalArticleContent from "@/components/pages/JournalArticleContent";

export default function JournalArticlePage({
  locale,
  id,
}: {
  locale: Locale;
  id: string;
}) {
  const post = getJournalPost(locale, id);
  if (!post) notFound();

  return <JournalArticleContent locale={locale} post={post} />;
}
