import type { ConditionSite } from "@/types";
import type { Locale } from "@/i18n/config";

/*
 * The three areas the Current Conditions section reports on.
 *
 * No weather values live here. Temperature, wind and snowfall are fetched
 * from Open-Meteo in the browser (src/lib/weather.ts); when that fails the
 * card says so rather than falling back to a written-in number.
 *
 * Coordinates point at the guided terrain, not at the nearest town — a
 * sea-level reading from a harbour says nothing about the snow 1,000 m above
 * it. Each one is checked against the elevation Open-Meteo resolves for it,
 * noted below, so a typo that lands the point in a fjord is obvious.
 *
 * Avalanche danger is deliberately absent. It is a judgement published by a
 * regional warning service, not something derivable from a weather model, so
 * each site carries a link to its official bulletin instead.
 *
 * Only `terrain` is translated. Place names, the warning services' own names
 * and the forecast regions they publish under are reproduced exactly as those
 * services write them, in every language — a bulletin is easier to find under
 * the name it is actually published with.
 */
const en: ConditionSite[] = [
  {
    id: "lofoten",
    location: "Lofoten",
    // Higravtindan, the high point of Austvågøya and the centre of the
    // Lofoten ski-mountaineering terrain (en.wikipedia.org/wiki/Higravtindan,
    // summit 1,148 m). Open-Meteo resolves this point to 1,052 m.
    latitude: 68.357,
    longitude: 14.7923,
    terrain: "Higravtindan massif, Austvågøya",
    avalancheForecast: {
      service: "Varsom (NVE)",
      region: "Lofoten og Vesterålen",
      url: "https://www.varsom.no/en/avalanches/avalanche-warnings/",
    },
  },
  {
    id: "valdez",
    location: "Valdez",
    // Thompson Pass in the Chugach, the heli- and touring hub northeast of
    // Valdez (en.wikipedia.org/wiki/Thompson_Pass, 2,805 ft / 855 m).
    // Open-Meteo resolves this point to 852 m.
    latitude: 61.12861,
    longitude: -145.72972,
    terrain: "Thompson Pass, Chugach Mountains",
    avalancheForecast: {
      service: "Valdez Avalanche Center",
      region: "Thompson Pass",
      url: "https://alaskasnow.org/valdez/",
    },
  },
  {
    id: "st-christoph",
    location: "St. Christoph",
    // St. Christoph am Arlberg village, in the Ski Arlberg area
    // (de.wikipedia.org/wiki/St._Christoph_am_Arlberg, 1,765 m).
    // Open-Meteo resolves this point to 1,769 m.
    latitude: 47.127222,
    longitude: 10.213056,
    terrain: "St. Christoph am Arlberg, Tyrol",
    avalancheForecast: {
      service: "Lawinenwarndienst Tirol",
      region: "Arlberg, Tyrol",
      url: "https://www.avalanche.report/bulletin",
    },
  },
];

const de: ConditionSite[] = [
  {
    id: "lofoten",
    location: "Lofoten",
    latitude: 68.357,
    longitude: 14.7923,
    terrain: "Higravtindan-Massiv, Austvågøya",
    avalancheForecast: {
      service: "Varsom (NVE)",
      region: "Lofoten og Vesterålen",
      url: "https://www.varsom.no/en/avalanches/avalanche-warnings/",
    },
  },
  {
    id: "valdez",
    location: "Valdez",
    latitude: 61.12861,
    longitude: -145.72972,
    terrain: "Thompson Pass, Chugach-Gebirge",
    avalancheForecast: {
      service: "Valdez Avalanche Center",
      region: "Thompson Pass",
      url: "https://alaskasnow.org/valdez/",
    },
  },
  {
    id: "st-christoph",
    location: "St. Christoph",
    latitude: 47.127222,
    longitude: 10.213056,
    terrain: "St. Christoph am Arlberg, Tirol",
    avalancheForecast: {
      service: "Lawinenwarndienst Tirol",
      region: "Arlberg, Tirol",
      url: "https://www.avalanche.report/bulletin",
    },
  },
];

const conditionSites: Record<Locale, ConditionSite[]> = { en, de };

export function getConditionSites(locale: Locale): ConditionSite[] {
  return conditionSites[locale];
}
