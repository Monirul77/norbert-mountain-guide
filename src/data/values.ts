import type { Value } from "@/types";
import type { Locale } from "@/i18n/config";

const en: Value[] = [
  {
    id: "challenge",
    icon: "mountain",
    title: "Challenge",
    description: "Push your limits and discover your strength.",
  },
  {
    id: "connection",
    icon: "sun",
    title: "Connection",
    description: "Share meaningful moments with like-minded people.",
  },
  {
    id: "transformation",
    icon: "heart",
    title: "Transformation",
    description:
      "Return home with new perspective and lasting memories.",
  },
  {
    id: "simplicity",
    icon: "leaf",
    title: "Simplicity",
    description: "Live simply, move lightly, appreciate deeply.",
  },
];

const de: Value[] = [
  {
    id: "challenge",
    icon: "mountain",
    title: "Herausforderung",
    description: "Gehen Sie an Ihre Grenzen und entdecken Sie Ihre Stärke.",
  },
  {
    id: "connection",
    icon: "sun",
    title: "Verbundenheit",
    description: "Teilen Sie bedeutsame Momente mit Gleichgesinnten.",
  },
  {
    id: "transformation",
    icon: "heart",
    title: "Wandel",
    description:
      "Kehren Sie mit neuer Perspektive und bleibenden Erinnerungen zurück.",
  },
  {
    id: "simplicity",
    icon: "leaf",
    title: "Einfachheit",
    description: "Einfach leben, leicht gehen, tief schätzen.",
  },
];

const values: Record<Locale, Value[]> = { en, de };

export function getValues(locale: Locale): Value[] {
  return values[locale];
}
