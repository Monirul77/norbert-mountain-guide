import type { Metadata } from "next";
import ImprintPage from "@/components/pages/ImprintPage";
import { getDictionary } from "@/i18n";

const LOCALE = "en" as const;

export const metadata: Metadata = {
  title: getDictionary(LOCALE).meta.imprint.title,
};

export default function Page() {
  return <ImprintPage locale={LOCALE} />;
}
