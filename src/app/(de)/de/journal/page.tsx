import type { Metadata } from "next";
import JournalPage from "@/components/pages/JournalPage";
import { getDictionary } from "@/i18n";

const LOCALE = "de" as const;

export const metadata: Metadata = {
  title: getDictionary(LOCALE).meta.journal.title,
  description: getDictionary(LOCALE).meta.journal.description,
};

export default function Page() {
  return <JournalPage locale={LOCALE} />;
}
