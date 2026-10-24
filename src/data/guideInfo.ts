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
      "Tour up to 30° steepness and approx. 800 m of ascent; solid skiing ability with basic turns required.",
  },
  {
    id: "moderate",
    label: "Moderate",
    description:
      "Tour up to 35° steepness and approx. 1,000 m of ascent; good fitness, solid skiing ability in all snow conditions and reliable kick-turn technique.",
  },
  {
    id: "advanced",
    label: "Advanced",
    description:
      "Tour over 35° steepness and more than 1,000 m of ascent, short sections up to 40° possible; good fitness, reliable kick-turn technique, confident descent technique in all snow conditions.",
  },
];

const difficultyDe: DifficultyLevel[] = [
  {
    id: "easy",
    label: "Easy",
    description:
      "Tour bis 30° Neigung und ca. 800 Hm, solides Fahrkönnen mit Grundschwüngen vorausgesetzt.",
  },
  {
    id: "moderate",
    label: "Moderate",
    description:
      "Tour bis 35° Neigung und ca. 1000 Hm, gute Kondition, solides Fahrkönnen bei allen Schneearten und sichere Spitzkehrentechnik.",
  },
  {
    id: "advanced",
    label: "Advanced",
    description:
      "Tour über 35° Neigung und mehr als 1000 Hm, kurze Passagen bis 40° Neigung möglich, gute Kondition, sichere Spitzkehrentechnik, sichere Abfahrtstechnik bei allen Schneearten.",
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
