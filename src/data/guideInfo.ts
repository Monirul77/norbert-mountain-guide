import type { GuideInfoItem, DifficultyLevel } from "@/types";
import type { Locale } from "@/i18n/config";

/*
 * ─────────────────────────────────────────────────────────────
 * PLACEHOLDER GUIDE INFORMATION
 * Sample copy written to match the tone of the site so the
 * Preparation section looks complete. Replace the text below with
 * the client's final policy details, protocols and gear list —
 * in BOTH languages.
 * `icon` values map to lucide icons in GuideInformation.tsx.
 * `label` on a difficulty level stays an English key: it selects the
 * level's colour and its translated name (see the `difficulty` map in
 * the dictionaries).
 * ─────────────────────────────────────────────────────────────
 */
const guideInfoEn: GuideInfoItem[] = [
  {
    id: "insurance",
    icon: "shield",
    title: "Insurance",
    body:
      "Every expedition is run under professional liability and mountain-rescue insurance. Guests are asked to carry their own travel and alpine-rescue cover — final policy details and recommended providers will be listed here.",
  },
  {
    id: "emergency-protocol",
    icon: "siren",
    title: "Emergency Protocol",
    body:
      "Each trip follows a documented emergency and evacuation plan. Every day begins with a check of communication devices, a defined turnaround time, and a clear plan for reaching help if conditions change.",
  },
  {
    id: "continued-training",
    icon: "graduation",
    title: "Continued Training",
    body:
      "Certifications are kept current every season — avalanche refreshers, wilderness first-aid recertification, and ongoing technical training. The mountains change constantly, and so does the preparation for them.",
  },
  {
    id: "standard-gear-list",
    icon: "backpack",
    title: "Standard Gear List",
    body:
      "A core equipment list is shared before every expedition and tailored to the route. A typical winter kit includes:",
    items: [
      "Mountaineering boots & crampons",
      "Ice axe, harness and helmet",
      "Avalanche transceiver, probe and shovel",
      "Layered technical clothing and shell",
      "Headlamp, gloves and eye protection",
    ],
  },
];

const guideInfoDe: GuideInfoItem[] = [
  {
    id: "insurance",
    icon: "shield",
    title: "Versicherung",
    body:
      "Jede Expedition wird mit Berufshaftpflicht- und Bergrettungsversicherung durchgeführt. Gäste werden gebeten, eine eigene Reise- und Alpinrettungsversicherung mitzubringen — die endgültigen Angaben zur Police und empfohlene Anbieter werden hier aufgeführt.",
  },
  {
    id: "emergency-protocol",
    icon: "siren",
    title: "Notfallprotokoll",
    body:
      "Jede Reise folgt einem dokumentierten Notfall- und Evakuierungsplan. Jeder Tag beginnt mit einer Kontrolle der Kommunikationsgeräte, einer festgelegten Umkehrzeit und einem klaren Plan, wie Hilfe erreicht wird, wenn sich die Bedingungen ändern.",
  },
  {
    id: "continued-training",
    icon: "graduation",
    title: "Laufende Weiterbildung",
    body:
      "Die Zertifizierungen werden jede Saison aktuell gehalten — Lawinenauffrischungen, Rezertifizierung in Erster Hilfe in der Wildnis und fortlaufendes technisches Training. Die Berge verändern sich ständig, und so auch die Vorbereitung auf sie.",
  },
  {
    id: "standard-gear-list",
    icon: "backpack",
    title: "Standard-Ausrüstungsliste",
    body:
      "Vor jeder Expedition wird eine Grundausrüstungsliste geteilt und auf die Route abgestimmt. Eine typische Winterausrüstung umfasst:",
    items: [
      "Bergschuhe und Steigeisen",
      "Eispickel, Gurt und Helm",
      "LVS-Gerät, Sonde und Schaufel",
      "Technische Bekleidung im Lagenprinzip und Hardshell",
      "Stirnlampe, Handschuhe und Augenschutz",
    ],
  },
];

const difficultyEn: DifficultyLevel[] = [
  {
    id: "easy",
    label: "Easy",
    description:
      "Gentle terrain and moderate days. Suitable for motivated beginners with a solid base of fitness.",
  },
  {
    id: "moderate",
    label: "Moderate",
    description:
      "Sustained days on varied terrain. Prior alpine experience and good conditioning are recommended.",
  },
  {
    id: "advanced",
    label: "Advanced",
    description:
      "Committing terrain, long days and technical sections. Strong experience and high fitness required.",
  },
];

const difficultyDe: DifficultyLevel[] = [
  {
    id: "easy",
    label: "Easy",
    description:
      "Sanftes Gelände und moderate Tage. Geeignet für motivierte Einsteiger mit solider Grundfitness.",
  },
  {
    id: "moderate",
    label: "Moderate",
    description:
      "Lange Tage in abwechslungsreichem Gelände. Alpine Vorerfahrung und gute Kondition werden empfohlen.",
  },
  {
    id: "advanced",
    label: "Advanced",
    description:
      "Ernstes Gelände, lange Tage und technische Passagen. Viel Erfahrung und hohe Fitness erforderlich.",
  },
];

const guideInfoItems: Record<Locale, GuideInfoItem[]> = {
  en: guideInfoEn,
  de: guideInfoDe,
};

const difficultyLevels: Record<Locale, DifficultyLevel[]> = {
  en: difficultyEn,
  de: difficultyDe,
};

export function getGuideInfoItems(locale: Locale): GuideInfoItem[] {
  return guideInfoItems[locale];
}

export function getDifficultyLevels(locale: Locale): DifficultyLevel[] {
  return difficultyLevels[locale];
}
