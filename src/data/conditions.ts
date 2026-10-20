import type { ConditionSite } from "@/types";
import type { Locale } from "@/i18n/config";

/*
 * The areas the Current Conditions section reports on.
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
  {
    id: "dachstein",
    location: "Dachstein",
    // Hoher Dachstein, the high point of the massif and the centre of the
    // Styrian glacier and south-face terrain
    // (de.wikipedia.org/wiki/Hoher_Dachstein, summit 2,995 m).
    // Open-Meteo resolves this point to 2,822 m.
    latitude: 47.4753,
    longitude: 13.6061,
    terrain: "Dachstein massif, Styria",
    avalancheForecast: {
      service: "Lawinenwarndienst Steiermark",
      region: "Dachstein, Styria",
      url: "https://www.lawine-steiermark.at/",
    },
  },
  {
    id: "piz-buin",
    location: "Piz Buin",
    // Piz Buin, the landmark of the Silvretta on the Vorarlberg/Grisons
    // border (de.wikipedia.org/wiki/Piz_Buin, summit 3,312 m).
    // Open-Meteo resolves this point to 3,149 m.
    latitude: 46.8442,
    longitude: 10.1194,
    terrain: "Silvretta massif, Vorarlberg",
    avalancheForecast: {
      service: "Lawinenwarndienst Vorarlberg",
      region: "Silvretta, Vorarlberg",
      url: "https://www.vorarlberg.at/lawine",
    },
  },
  {
    id: "zederhaus",
    location: "Zederhaus",
    // The Zederhaus valley in the Lungau, which runs north into the southern
    // Hohe Tauern (de.wikipedia.org/wiki/Zederhaus, village 1,096 m). The
    // model cell spans the valley walls, so Open-Meteo resolves this point to
    // 1,795 m — touring height rather than the valley floor.
    latitude: 47.1333,
    longitude: 13.5083,
    terrain: "Zederhaus valley, Hohe Tauern",
    avalancheForecast: {
      service: "Lawinenwarndienst Salzburg",
      region: "Lungau, Salzburg",
      url: "https://www.lawine.salzburg.at/",
    },
  },
  {
    id: "romsdalen",
    location: "Åndalsnes",
    // The Vengetindan massif above Romsdalen, rather than Åndalsnes itself:
    // the town sits at the head of the fjord and every grid cell over it
    // resolves to about 10 m (de.wikipedia.org/wiki/Vengetindan, 1,852 m).
    // Open-Meteo resolves this point to 1,405 m.
    latitude: 62.4833,
    longitude: 7.8,
    terrain: "Romsdalen, Møre og Romsdal",
    avalancheForecast: {
      service: "Varsom (NVE)",
      region: "Romsdal",
      url: "https://www.varsom.no/en/avalanches/avalanche-warnings/",
    },
  },
  {
    id: "tromso",
    location: "Tromsø",
    // Tromsdalstinden, the peak above the city and the area's best-known ski
    // tour (no.wikipedia.org/wiki/Tromsdalstinden, summit 1,238 m). Tromsø is
    // an archipelago and most cells around it are sea, so this is the highest
    // land the model offers nearby: Open-Meteo resolves it to 706 m.
    latitude: 69.6333,
    longitude: 19.1333,
    terrain: "Tromsdalstinden, Troms",
    avalancheForecast: {
      service: "Varsom (NVE)",
      region: "Tromsø",
      url: "https://www.varsom.no/en/avalanches/avalanche-warnings/",
    },
  },
  {
    id: "niseko",
    location: "Niseko United",
    // The Annupuri massif that the four Niseko United resorts share
    // (en.wikipedia.org/wiki/Niseko_Annupuri, summit 1,308 m). The point sits
    // on the upper mountain rather than at a village base: Open-Meteo
    // resolves it to 929 m, mid-way up the 255–1,188 m lift-served band.
    latitude: 42.87,
    longitude: 140.65,
    terrain: "Niseko Annupuri, Hokkaido",
    avalancheForecast: {
      service: "Niseko Avalanche Information",
      region: "Niseko",
      url: "https://niseko.nadare.info/",
    },
  },
  {
    id: "rusutsu",
    location: "Rusutsu",
    // Mt. Isola, the highest of the three Rusutsu hills
    // (en.wikipedia.org/wiki/Rusutsu, Isola 994 m).
    // Open-Meteo resolves this point to 685 m.
    //
    // No avalancheForecast: Japan's recreational bulletins cover a handful of
    // areas, and Rusutsu is not among them. The nearest is the Japan
    // Avalanche Network's Niseko/Yotei/Yoichi region, which does not state
    // that it includes Rusutsu — so no link is given rather than one that
    // would overstate its coverage.
    latitude: 42.7247,
    longitude: 140.9097,
    terrain: "Mt. Isola, Hokkaido",
  },
  {
    id: "nozawa-onsen",
    location: "Nozawa Onsen",
    // Mt. Kenashi above the village, the high point of the ski area
    // (en.wikipedia.org/wiki/Nozawaonsen,_Nagano, Kenashi 1,650 m).
    // Open-Meteo resolves this point to 1,031 m.
    //
    // No avalancheForecast: no Japan Avalanche Network region names Nozawa
    // Onsen. Hakuba and Myōkō are separate massifs 25 km or more away, so
    // neither bulletin is linked here.
    latitude: 36.9333,
    longitude: 138.4667,
    terrain: "Mt. Kenashi, Nagano",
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
  {
    id: "dachstein",
    location: "Dachstein",
    latitude: 47.4753,
    longitude: 13.6061,
    terrain: "Dachstein-Massiv, Steiermark",
    avalancheForecast: {
      service: "Lawinenwarndienst Steiermark",
      region: "Dachstein, Steiermark",
      url: "https://www.lawine-steiermark.at/",
    },
  },
  {
    id: "piz-buin",
    location: "Piz Buin",
    latitude: 46.8442,
    longitude: 10.1194,
    terrain: "Silvretta-Massiv, Vorarlberg",
    avalancheForecast: {
      service: "Lawinenwarndienst Vorarlberg",
      region: "Silvretta, Vorarlberg",
      url: "https://www.vorarlberg.at/lawine",
    },
  },
  {
    id: "zederhaus",
    location: "Zederhaus",
    latitude: 47.1333,
    longitude: 13.5083,
    terrain: "Zederhaustal, Hohe Tauern",
    avalancheForecast: {
      service: "Lawinenwarndienst Salzburg",
      region: "Lungau, Salzburg",
      url: "https://www.lawine.salzburg.at/",
    },
  },
  {
    id: "romsdalen",
    location: "Åndalsnes",
    latitude: 62.4833,
    longitude: 7.8,
    terrain: "Romsdalen, Møre og Romsdal",
    avalancheForecast: {
      service: "Varsom (NVE)",
      region: "Romsdal",
      url: "https://www.varsom.no/en/avalanches/avalanche-warnings/",
    },
  },
  {
    id: "tromso",
    location: "Tromsø",
    latitude: 69.6333,
    longitude: 19.1333,
    terrain: "Tromsdalstinden, Troms",
    avalancheForecast: {
      service: "Varsom (NVE)",
      region: "Tromsø",
      url: "https://www.varsom.no/en/avalanches/avalanche-warnings/",
    },
  },
  {
    id: "niseko",
    location: "Niseko United",
    latitude: 42.87,
    longitude: 140.65,
    terrain: "Niseko Annupuri, Hokkaido",
    avalancheForecast: {
      service: "Niseko Avalanche Information",
      region: "Niseko",
      url: "https://niseko.nadare.info/",
    },
  },
  {
    id: "rusutsu",
    location: "Rusutsu",
    latitude: 42.7247,
    longitude: 140.9097,
    terrain: "Mt. Isola, Hokkaido",
  },
  {
    id: "nozawa-onsen",
    location: "Nozawa Onsen",
    latitude: 36.9333,
    longitude: 138.4667,
    terrain: "Mt. Kenashi, Nagano",
  },
];

const conditionSites: Record<Locale, ConditionSite[]> = { en, de };

export function getConditionSites(locale: Locale): ConditionSite[] {
  return conditionSites[locale];
}
