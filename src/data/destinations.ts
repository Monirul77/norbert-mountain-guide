import type { MapRegion } from "@/types";
import { defaultLocale } from "@/i18n/config";
import { getExpeditions } from "./expeditions";

/*
 * ─────────────────────────────────────────────────────────────
 * REGIONS FOR THE SCHEMATIC DESTINATION LOCATOR
 *
 * This file adds ONE thing the site did not already hold: an approximate
 * centre coordinate per guiding region, so each region can be placed on the
 * locator in `components/ui/DestinationMap.tsx`.
 *
 * Everything else is derived from existing data — destination names come from
 * `expeditions.ts`, and `conditionId` points at the matching sample report in
 * `conditions.ts`. Adding an expedition there puts it on the locator with no
 * change here.
 *
 * This list is NOT per-locale. The ids and coordinates are language-neutral,
 * and the destination names are place and event names that read the same in
 * every language, so they are taken from the default locale's expeditions.
 * Only the region's own display name is translated, through `map.regions` in
 * the dictionaries — `label` below is the English name and the fallback.
 *
 * The coordinates are rounded region centres (roughly one decimal degree, so
 * tens of kilometres). They are good enough to show WHERE in the world a
 * region sits and nothing more — they are not survey data, not route data,
 * and must never be used for navigation. The locator draws no coastlines or
 * terrain, precisely so it cannot be mistaken for a real basemap; see that
 * component's header for what replacing it with a real map would involve.
 * ─────────────────────────────────────────────────────────────
 */

/** Names of expeditions filed under a given `region` value in expeditions.ts. */
function destinationsIn(region: string): string[] {
  return getExpeditions(defaultLocale)
    .filter((e) => e.region === region)
    .map((e) => e.title);
}

export const mapRegions: MapRegion[] = [
  {
    id: "alaska",
    label: "Alaska",
    lat: 61.1,
    lon: -146.3,
    // No expedition is filed under this region yet — it appears here because
    // conditions.ts carries a report for Valdez.
    destinations: destinationsIn("ALASKA"),
    conditionId: "valdez",
  },
  {
    id: "alps",
    label: "Alps",
    lat: 45.9,
    lon: 7.3,
    destinations: destinationsIn("ALPS"),
  },
  {
    id: "austria",
    label: "Austria",
    lat: 47.3,
    lon: 11.9,
    destinations: destinationsIn("AUSTRIA"),
    conditionId: "st-christoph",
  },
  {
    id: "norway",
    label: "Norway",
    lat: 68.2,
    lon: 14.0,
    destinations: destinationsIn("NORWAY"),
    conditionId: "lofoten",
  },
  {
    id: "patagonia",
    label: "Patagonia",
    lat: -49.3,
    lon: -73.0,
    destinations: destinationsIn("PATAGONIA"),
  },
];
