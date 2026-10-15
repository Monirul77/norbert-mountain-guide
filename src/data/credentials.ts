import type { Credential } from "@/types";
import type { Locale } from "@/i18n/config";

const en: Credential[] = [
  {
    id: "austrian-ski-mountaineering",
    title: "Certified Austrian Ski Mountaineering Guide",
  },
  {
    id: "canadian-ski-guide",
    title: "Level 4 Canadian Ski Guide",
  },
  {
    id: "austrian-snow-sport",
    title: "Certified Austrian Snow Sport Instructor and Trainer",
  },
  {
    id: "global-guiding",
    title: "Global Guiding License",
  },
  {
    id: "alpine-association",
    title: "Austrian Alpine Association High-Alpine Guide",
  },
  {
    id: "avalanche-rescue",
    title: "Certified Avalanche Rescue Professional",
  },
  {
    id: "icf-coach",
    title: "ICF Certified Coach (ACC)",
  },
];

/*
 * The German titles use the established name of each qualification where one
 * exists (Skiführer, Hochalpinführer), rather than a literal translation of
 * the English wording.
 */
const de: Credential[] = [
  {
    id: "austrian-ski-mountaineering",
    title: "Staatlich geprüfter österreichischer Skiführer",
  },
  {
    id: "canadian-ski-guide",
    title: "Kanadischer Skiführer, Level 4",
  },
  {
    id: "austrian-snow-sport",
    title: "Geprüfter österreichischer Schneesportlehrer und Trainer",
  },
  {
    id: "global-guiding",
    title: "Globale Bergführerlizenz",
  },
  {
    id: "alpine-association",
    title: "Hochalpinführer des Österreichischen Alpenvereins",
  },
  {
    id: "avalanche-rescue",
    title: "Zertifizierter Experte für Lawinenrettung",
  },
  {
    id: "icf-coach",
    title: "ICF-zertifizierter Coach (ACC)",
  },
];

const credentials: Record<Locale, Credential[]> = { en, de };

export function getCredentials(locale: Locale): Credential[] {
  return credentials[locale];
}
