import type { WeatherCondition } from "@/types";

export const conditions: WeatherCondition[] = [
  {
    id: "lofoten",
    location: "Lofoten",
    temperature: "−8°C",
    snow: "45 cm new snow, powder",
    wind: "14 km/h SW",
    avalanche: "Moderate",
    updated: "2 hours ago",
  },
  {
    id: "valdez",
    location: "Valdez",
    temperature: "−14°C",
    snow: "60 cm recent snowfall, packed below",
    wind: "28 km/h NW",
    avalanche: "High",
    updated: "5 hours ago",
  },
  {
    id: "st-christoph",
    location: "St. Christoph",
    temperature: "−4°C",
    snow: "22 cm groomed base, variable upper",
    wind: "6 km/h E",
    avalanche: "Low",
    updated: "1 hour ago",
  },
];
