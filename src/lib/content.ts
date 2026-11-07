import type { ArticleSection, Expedition, JournalPost, JourneyReport } from "@/types";
import type { Locale } from "@/i18n/config";
import { API_BASE_URL } from "@/lib/apiBase";

interface ContentEnvelope<T> {
  ok: true;
  data: T;
}

class ContentApiError extends Error {
  constructor(
    readonly statusCode: number,
    path: string,
  ) {
    super(`Content API request failed (${statusCode}): ${path}`);
  }
}

interface StoryRecord {
  id: string;
  tagEn?: string | null;
  tagDe?: string | null;
  titleEn: string;
  titleDe: string;
  excerptEn?: string | null;
  excerptDe?: string | null;
  dateEn?: string | null;
  dateDe?: string | null;
  readTime?: number | null;
  image?: string | null;
  altEn?: string | null;
  altDe?: string | null;
  gradient?: string | null;
  leadEn?: string | null;
  leadDe?: string | null;
  sectionsEn?: ArticleSection[] | null;
  sectionsDe?: ArticleSection[] | null;
  takeawayEn?: string | null;
  takeawayDe?: string | null;
  author?: string | null;
  relatedJourneyId?: string | null;
  sample?: boolean;
}

async function fetchJson<T>(path: string): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, { cache: "no-store" });
  if (!response.ok) {
    throw new ContentApiError(response.status, path);
  }

  const payload = (await response.json()) as ContentEnvelope<T> | { ok?: boolean };
  if (payload.ok !== true || !("data" in payload)) {
    throw new Error(`Content API returned an invalid response: ${path}`);
  }
  return payload.data;
}

function toJournalPost(record: StoryRecord, locale: Locale): JournalPost {
  const image = record.image ?? undefined;
  return {
    id: record.id,
    tag: (locale === "en" ? record.tagEn : record.tagDe) ?? "",
    title: locale === "en" ? record.titleEn : record.titleDe,
    excerpt: (locale === "en" ? record.excerptEn : record.excerptDe) ?? "",
    date: (locale === "en" ? record.dateEn : record.dateDe) ?? "",
    readTime: record.readTime ?? 0,
    image: image?.startsWith("/uploads/") ? `${API_BASE_URL}${image}` : image,
    alt: (locale === "en" ? record.altEn : record.altDe) ?? undefined,
    gradient: record.gradient ?? "from-[#16263c] via-[#22374f] to-[#101c2e]",
    lead: (locale === "en" ? record.leadEn : record.leadDe) ?? undefined,
    sections:
      (locale === "en" ? record.sectionsEn : record.sectionsDe) ?? [],
    takeaway:
      (locale === "en" ? record.takeawayEn : record.takeawayDe) ?? undefined,
    author: record.author ?? undefined,
    relatedJourneyId: record.relatedJourneyId ?? undefined,
    sample: record.sample ?? false,
  };
}

export async function getPublicStories(locale: Locale): Promise<JournalPost[]> {
  const records = await fetchJson<StoryRecord[]>("/api/v1/content/stories");
  return records.map((record) => toJournalPost(record, locale));
}

export async function getPublicStory(
  id: string,
  locale: Locale,
): Promise<JournalPost | null> {
  try {
    const record = await fetchJson<StoryRecord>(
      `/api/v1/content/stories/${encodeURIComponent(id)}`,
    );
    return toJournalPost(record, locale);
  } catch (error) {
    if (error instanceof ContentApiError && error.statusCode === 404) return null;
    throw error;
  }
}

export async function getPublicExpeditions(): Promise<Expedition[]> {
  return fetchJson<Expedition[]>("/api/v1/content/expeditions");
}

export async function getPublicJourneyReports(): Promise<JourneyReport[]> {
  return fetchJson<JourneyReport[]>("/api/v1/content/journey-reports");
}
