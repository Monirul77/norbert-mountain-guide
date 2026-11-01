import type { Metadata } from "next";
import { notFound } from "next/navigation";
import JourneyReportPage from "@/components/pages/JourneyReportPage";
import { getExpeditions } from "@/data/expeditions";
import { getJourneyReport, getJourneyReportIds } from "@/data/journeys";
import { getDictionary } from "@/i18n";

const LOCALE = "de" as const;

export function generateStaticParams() {
  return getJourneyReportIds().map((id) => ({ id }));
}

export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const expedition = getExpeditions(LOCALE).find((item) => item.id === id);
  const report = getJourneyReport(LOCALE, id);
  if (!expedition || !report) return {};
  return {
    title: `${expedition.title} — ${getDictionary(LOCALE).meta.expeditions.title}`,
    description: report.lead,
  };
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!getJourneyReport(LOCALE, id)) notFound();
  return <JourneyReportPage locale={LOCALE} id={id} />;
}
