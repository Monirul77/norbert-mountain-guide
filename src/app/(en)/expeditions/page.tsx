import type { Metadata } from "next";
import ExpeditionsPage from "@/components/pages/ExpeditionsPage";
import { getDictionary } from "@/i18n";

const LOCALE = "en" as const;

export const metadata: Metadata = {
  title: getDictionary(LOCALE).meta.expeditions.title,
  description: getDictionary(LOCALE).meta.expeditions.description,
};

export default function Page() {
  return <ExpeditionsPage locale={LOCALE} />;
}
