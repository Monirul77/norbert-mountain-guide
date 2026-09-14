import type { Resource } from "@/types";

export const resources: Resource[] = [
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
