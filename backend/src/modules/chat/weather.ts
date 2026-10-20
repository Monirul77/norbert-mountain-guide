/*
 * Server-side Open-Meteo client for the chat assistant's weather tool.
 *
 * A lean port of the browser client in the frontend's src/lib/weather.ts —
 * same endpoint, same WMO code table, same anonymous free tier (no API key).
 * The differences are deliberate:
 *
 *   - one site per call, because the model asks about one area at a time;
 *   - an in-process TTL cache instead of sessionStorage, so a burst of chat
 *     traffic resolves to a single upstream request per area per 15 minutes;
 *   - the output is a sentence for a language model to read, not a view model.
 *
 * Avalanche danger is deliberately absent, exactly as it is on the website.
 * It is a judgement published by a regional warning service, not something
 * derivable from a weather model. The tool returns the bulletin link instead.
 *
 * Weather data by Open-Meteo.com, licensed CC BY 4.0.
 */
import { CONDITION_SITES, type ChatConditionSite } from "./knowledge.generated.js";

const FORECAST_ENDPOINT = "https://api.open-meteo.com/v1/forecast";

/** Open-Meteo refreshes "current" from 15-minutely data; re-asking sooner cannot pay off. */
const CACHE_TTL_MS = 15 * 60 * 1000;

const REQUEST_TIMEOUT_MS = 8_000;

/** The WMO `weather_code` table, worded for a mountain audience. */
const WMO_DESCRIPTIONS: Record<number, string> = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Rime fog",
  51: "Light drizzle",
  53: "Drizzle",
  55: "Heavy drizzle",
  56: "Light freezing drizzle",
  57: "Freezing drizzle",
  61: "Light rain",
  63: "Rain",
  65: "Heavy rain",
  66: "Light freezing rain",
  67: "Freezing rain",
  71: "Light snow",
  73: "Moderate snow",
  75: "Heavy snow",
  77: "Snow grains",
  80: "Light rain showers",
  81: "Rain showers",
  82: "Violent rain showers",
  85: "Light snow showers",
  86: "Heavy snow showers",
  95: "Thunderstorm",
  96: "Thunderstorm with hail",
  99: "Thunderstorm with heavy hail",
};

const COMPASS = [
  "N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE",
  "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW",
] as const;

function describeWeatherCode(code: number): string {
  return WMO_DESCRIPTIONS[code] ?? `WMO code ${code}`;
}

/** Meteorological bearing (the direction wind blows *from*) to a compass label. */
function compassPoint(degrees: number): string {
  const normalized = ((degrees % 360) + 360) % 360;
  // The modulo bounds this to 0-15, so the lookup always hits; the fallback
  // only exists to satisfy noUncheckedIndexedAccess.
  return COMPASS[Math.round(normalized / 22.5) % 16] ?? "N";
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

export function findConditionSite(id: string): ChatConditionSite | undefined {
  return CONDITION_SITES.find((s) => s.id === id);
}

export const CONDITION_SITE_IDS = CONDITION_SITES.map((s) => s.id);

interface CacheEntry {
  fetchedAt: number;
  summary: string;
}

const cache = new Map<string, CacheEntry>();

interface RawCurrent {
  temperature_2m: number;
  weather_code: number;
  wind_speed_10m: number;
  wind_direction_10m: number;
}

function parseCurrent(raw: unknown): { current: RawCurrent; elevation: number } | null {
  if (typeof raw !== "object" || raw === null) return null;
  const body = raw as { elevation?: unknown; current?: Partial<RawCurrent> };
  const current = body.current;
  if (
    !isFiniteNumber(body.elevation) ||
    typeof current !== "object" ||
    current === null ||
    !isFiniteNumber(current.temperature_2m) ||
    !isFiniteNumber(current.weather_code) ||
    !isFiniteNumber(current.wind_speed_10m) ||
    !isFiniteNumber(current.wind_direction_10m)
  ) {
    return null;
  }
  return { current: current as RawCurrent, elevation: body.elevation };
}

function buildUrl(site: ChatConditionSite): string {
  const params = new URLSearchParams({
    latitude: String(site.latitude),
    longitude: String(site.longitude),
    current: "temperature_2m,weather_code,wind_speed_10m,wind_direction_10m",
    timezone: "auto",
  });
  return `${FORECAST_ENDPOINT}?${params.toString()}`;
}

/**
 * Current conditions for one area, as a line of prose for the model.
 *
 * Never throws: an unreachable or unusable upstream becomes a sentence saying
 * so, because a tool error that reaches the model as a string lets it tell the
 * visitor the truth, whereas a thrown error would abort the whole answer.
 */
export async function getConditionsSummary(siteId: string): Promise<string> {
  const site = findConditionSite(siteId);
  if (!site) {
    return `Unknown area "${siteId}". Available areas: ${CONDITION_SITE_IDS.join(", ")}.`;
  }

  const cached = cache.get(site.id);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached.summary;
  }

  // Some areas — parts of Japan, for instance — have no public bulletin at
  // all. Say that outright rather than interpolating `undefined`, and never
  // substitute a neighbouring range's forecast.
  const bulletin = site.avalancheService
    ? `Avalanche danger is not included here and must be read from the official ` +
      `bulletin: ${site.avalancheService} (${site.avalancheRegion}) ${site.avalancheUrl}`
    : `Avalanche danger is not included here, and no public avalanche bulletin ` +
      `is published for this area. Advise relying on resort patrol and local ` +
      `guiding advice; do not offer another region's bulletin as a substitute.`;

  let parsed: { current: RawCurrent; elevation: number } | null = null;
  try {
    const response = await fetch(buildUrl(site), {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (response.ok) {
      parsed = parseCurrent(await response.json());
    }
  } catch {
    // Fall through to the unavailable message below.
  }

  if (!parsed) {
    return (
      `Live weather for ${site.location} is unavailable right now. ` +
      `Tell the visitor the reading could not be fetched and point them to ` +
      `the forecast services on /#preparation. ${bulletin}`
    );
  }

  const { current, elevation } = parsed;
  const summary =
    `${site.location} (${site.terrain}), at ${Math.round(elevation)} m: ` +
    `${describeWeatherCode(current.weather_code)}, ` +
    `${Math.round(current.temperature_2m)} °C, ` +
    `wind ${Math.round(current.wind_speed_10m)} km/h from the ` +
    `${compassPoint(current.wind_direction_10m)}. ` +
    `These are current observations only, not an assessment of whether ` +
    `conditions are suitable. ${bulletin}`;

  cache.set(site.id, { fetchedAt: Date.now(), summary });
  return summary;
}

/** Test seam: drops the TTL cache so a test can control what upstream returns. */
export function clearWeatherCache(): void {
  cache.clear();
}
