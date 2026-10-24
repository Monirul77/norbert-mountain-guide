import type { Metadata } from "next";
import EquipmentPage from "@/components/pages/EquipmentPage";
import { getDictionary } from "@/i18n";

const LOCALE = "en" as const;

export const metadata: Metadata = {
  title: getDictionary(LOCALE).meta.equipment.title,
};

export default function Page() {
  return <EquipmentPage locale={LOCALE} />;
}
