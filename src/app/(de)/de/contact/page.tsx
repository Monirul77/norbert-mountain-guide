import type { Metadata } from "next";
import ContactPage from "@/components/pages/ContactPage";
import { getDictionary } from "@/i18n";

const LOCALE = "de" as const;

export const metadata: Metadata = {
  title: getDictionary(LOCALE).meta.contact.title,
  description: getDictionary(LOCALE).meta.contact.description,
};

export default function Page() {
  return <ContactPage locale={LOCALE} />;
}
