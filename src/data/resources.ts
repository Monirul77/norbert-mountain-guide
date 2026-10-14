import type { Resource } from "@/types";
import type { Locale } from "@/i18n/config";

/* Service names, URLs and logos are the same everywhere; only the category
 * and the description are translated. */
const en: Resource[] = [
  {
    id: "alpenvereinaktiv",
    name: "Alpenvereinaktiv",
    category: "MAPS & ROUTES",
    description:
      "Detailed hiking and ski touring maps with live route conditions across the Alps.",
    url: "https://www.alpenvereinaktiv.com",
    logo: "/images/logos/resources/alpenverein.png",
  },
  {
    id: "skida",
    name: "Skida",
    category: "CONDITIONS",
    description:
      "Community-driven ski touring reports and snow conditions across Scandinavia.",
    url: "https://skida.no",
    logo: "/images/logos/resources/skida.png",
  },
  {
    id: "swisstopo",
    name: "Swisstopo",
    category: "MAPS & ROUTES",
    description:
      "Official Swiss topographic maps — the most precise reference for Alpine route planning.",
    url: "https://www.swisstopo.admin.ch",
    logo: "/images/logos/resources/swisstopo.png",
  },
  {
    id: "varsom",
    name: "Varsom",
    category: "AVALANCHE",
    description:
      "Official Norwegian avalanche warning service with daily hazard ratings and forecasts.",
    url: "https://www.varsom.no",
    logo: "/images/logos/resources/varsom.png",
  },
  {
    id: "windy",
    name: "Windy",
    category: "WEATHER",
    description:
      "Advanced meteorological visualisation with high-resolution wind, rain, and temperature data.",
    url: "https://www.windy.com",
    logo: "/images/logos/resources/windy.png",
  },
  {
    id: "yr",
    name: "YR",
    category: "WEATHER",
    description:
      "Norway's leading meteorological service — the benchmark forecast for mountain weather.",
    url: "https://www.yr.no",
    logo: "/images/logos/resources/yr.png",
  },
];

const de: Resource[] = [
  {
    id: "alpenvereinaktiv",
    name: "Alpenvereinaktiv",
    category: "KARTEN & ROUTEN",
    description:
      "Detaillierte Wander- und Skitourenkarten mit aktuellen Routenbedingungen in den gesamten Alpen.",
    url: "https://www.alpenvereinaktiv.com",
    logo: "/images/logos/resources/alpenverein.png",
  },
  {
    id: "skida",
    name: "Skida",
    category: "BEDINGUNGEN",
    description:
      "Von der Community getragene Skitourenberichte und Schneebedingungen aus ganz Skandinavien.",
    url: "https://skida.no",
    logo: "/images/logos/resources/skida.png",
  },
  {
    id: "swisstopo",
    name: "Swisstopo",
    category: "KARTEN & ROUTEN",
    description:
      "Offizielle Schweizer Landeskarten — die präziseste Grundlage für die alpine Routenplanung.",
    url: "https://www.swisstopo.admin.ch",
    logo: "/images/logos/resources/swisstopo.png",
  },
  {
    id: "varsom",
    name: "Varsom",
    category: "LAWINEN",
    description:
      "Offizieller norwegischer Lawinenwarndienst mit täglichen Gefahrenstufen und Prognosen.",
    url: "https://www.varsom.no",
    logo: "/images/logos/resources/varsom.png",
  },
  {
    id: "windy",
    name: "Windy",
    category: "WETTER",
    description:
      "Fortgeschrittene meteorologische Visualisierung mit hochaufgelösten Wind-, Niederschlags- und Temperaturdaten.",
    url: "https://www.windy.com",
    logo: "/images/logos/resources/windy.png",
  },
  {
    id: "yr",
    name: "YR",
    category: "WETTER",
    description:
      "Norwegens führender meteorologischer Dienst — der Maßstab für Bergwetterprognosen.",
    url: "https://www.yr.no",
    logo: "/images/logos/resources/yr.png",
  },
];

const resources: Record<Locale, Resource[]> = { en, de };

export function getResources(locale: Locale): Resource[] {
  return resources[locale];
}
