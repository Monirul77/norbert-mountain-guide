import type { Metadata } from "next";
import PrivacyPage from "@/components/pages/PrivacyPage";
import { getDictionary } from "@/i18n";

const LOCALE = "de" as const;

export const metadata: Metadata = {
  title: getDictionary(LOCALE).meta.privacy.title,
};

export default function Page() {
  return <PrivacyPage locale={LOCALE} />;
}
