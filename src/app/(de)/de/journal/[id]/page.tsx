import type { Metadata } from "next";
import { notFound } from "next/navigation";
import JournalArticlePage from "@/components/pages/JournalArticlePage";
import { getJournalPost, getJournalPostIds } from "@/data/journal";
import { getDictionary } from "@/i18n";

const LOCALE = "de" as const;

export function generateStaticParams() {
  return getJournalPostIds().map((id) => ({ id }));
}

export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const post = getJournalPost(LOCALE, id);
  if (!post) return {};
  return {
    title: `${post.title} — ${getDictionary(LOCALE).meta.journal.title}`,
    description: post.excerpt,
  };
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!getJournalPost(LOCALE, id)) notFound();
  return <JournalArticlePage locale={LOCALE} id={id} />;
}
