/*
 * Open-Meteo client for the "Current Conditions" section.
 *
 * The site is a static export (`output: "export"` in next.config.ts), so this
 * runs in the browser — the same place `src/lib/api.ts` runs. Open-Meteo's
 * forecast endpoint accepts comma-separated coordinates and answers with one
 * object per site in the order given, so every card costs a single request.
 *
 * No API key: the free tier is anonymous. Nothing here reads an env var, so
 * there is no secret to leak into the static bundle.
 *
 * Weather data by Open-Meteo.com, licensed CC BY 4.0. The section renders
 * that credit — see MountainConditions.tsx.
 */

import type { ConditionSite, SiteWeather } from "@/types";

const FORECAST_ENDPOINT = "https://api.open-meteo.com/v1/forecast";

/** Open-Meteo refreshes "current" from 15-minutely model data; re-asking sooner cannot pay off. */
export const CACHE_TTL_MS = 15 * 60 * 1000;

/** Past this age a reading is labelled stale rather than presented as current. */
export const STALE_AFTER_MS = 3 * 60 * 60 * 1000;

/** Bumped whenever the cached shape changes, so an old entry is discarded rather than misread. */
const CACHE_KEY = "norb.mountain-conditions.v1";

const SNOW_WINDOW_HOURS = 24;

export class WeatherUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WeatherUnavailableError";
  }
}

/* ── WMO weather codes ────────────────────────────────────────────
   The code table Open-Meteo documents for `weather_code`, worded for a
   mountain audience. An unlisted code falls back to the raw number rather
   than to a guess, so a model change shows up as something to fix. */
const WMO_DESCRIPTIONS: Record<number, string> = {
  0:  "Clear sky",
  1:  "Mainly clear",
  2:  "Partly cloudy",
  3:  "Overcast",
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

export function describeWeatherCode(code: number): string {
  return WMO_DESCRIPTIONS[code] ?? `WMO code ${code}`;
}

const COMPASS = [
  "N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE",
  "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW",
] as const;

/** Meteorological bearing (the direction the wind blows *from*) to a 16-point compass label. */
export function compassPoint(degrees: number): string {
  const normalized = (((degrees % 360) + 360) % 360);
  return COMPASS[Math.round(normalized / 22.5) % 16];
}

/* ── Response parsing ─────────────────────────────────────────────
   Everything below treats the payload as untrusted: a field that is not the
   number it should be makes that site unavailable rather than rendering as
   "NaN°C". */

interface RawCurrent {
  time: string;
  temperature_2m: number;
  weather_code: number;
  wind_speed_10m: number;
  wind_direction_10m: number;
}

interface RawLocation {
  elevation: number;
  utc_offset_seconds: number;
  current: RawCurrent;
  hourly: { time: string[]; snowfall: number[] };
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/**
 * Open-Meteo stamps times in the location's own zone with no offset suffix
 * ("2026-10-10T23:00"), and reports that zone's offset separately. Reading
 * the stamp as UTC and backing the offset out yields the true instant.
 */
function toEpochMs(localTimestamp: string, utcOffsetSeconds: number): number {
  const asUtc = Date.parse(`${localTimestamp}:00Z`);
  return Number.isNaN(asUtc) ? Number.NaN : asUtc - utcOffsetSeconds * 1000;
}

function isRawLocation(value: unknown): value is RawLocation {
  if (typeof value !== "object" || value === null) return false;
  const loc = value as Partial<RawLocation>;
  const current = loc.current;
  const hourly = loc.hourly;
  return (
    isFiniteNumber(loc.elevation) &&
    isFiniteNumber(loc.utc_offset_seconds) &&
    typeof current === "object" && current !== null &&
    typeof current.time === "string" &&
    isFiniteNumber(current.temperature_2m) &&
    isFiniteNumber(current.weather_code) &&
    isFiniteNumber(current.wind_speed_10m) &&
    isFiniteNumber(current.wind_direction_10m) &&
    typeof hourly === "object" && hourly !== null &&
    Array.isArray(hourly.time) &&
    Array.isArray(hourly.snowfall) &&
    hourly.time.length === hourly.snowfall.length
  );
}

/**
 * Totals the hourly snowfall inside a 24 h window on one side of `pivotMs`.
 * Each hourly value covers the hour *preceding* its stamp, so a stamp belongs
 * to the past window when it falls on or before the pivot. Returns `null`
 * when the series does not cover the whole window — a partial total would
 * read as a real one and understate the snow.
 */
function sumSnowfall(
  hourly: RawLocation["hourly"],
  utcOffsetSeconds: number,
  pivotMs: number,
  direction: "past" | "next",
): number | null {
  const windowMs = SNOW_WINDOW_HOURS * 60 * 60 * 1000;
  const start = direction === "past" ? pivotMs - windowMs : pivotMs;
  const end = direction === "past" ? pivotMs : pivotMs + windowMs;

  let total = 0;
  let hoursCovered = 0;

  for (let i = 0; i < hourly.time.length; i += 1) {
    const stamp = toEpochMs(hourly.time[i], utcOffsetSeconds);
    if (Number.isNaN(stamp) || stamp <= start || stamp > end) continue;

    const value = hourly.snowfall[i];
    // A null hour is a gap in the model output, not a zero.
    if (!isFiniteNumber(value)) return null;
    total += value;
    hoursCovered += 1;
  }

  if (hoursCovered < SNOW_WINDOW_HOURS) return null;
  return Math.round(total * 10) / 10;
}

function parseLocation(raw: unknown): SiteWeather | null {
  if (!isRawLocation(raw)) return null;

  const observedAt = toEpochMs(raw.current.time, raw.utc_offset_seconds);
  if (Number.isNaN(observedAt)) return null;

  return {
    elevationM: Math.round(raw.elevation),
    temperatureC: raw.current.temperature_2m,
    weatherCode: raw.current.weather_code,
    windSpeedKmh: raw.current.wind_speed_10m,
    windDirectionDeg: raw.current.wind_direction_10m,
    observedAt,
    utcOffsetSeconds: raw.utc_offset_seconds,
    recentSnowfallCm: sumSnowfall(raw.hourly, raw.utc_offset_seconds, observedAt, "past"),
    forecastSnowfallCm: sumSnowfall(raw.hourly, raw.utc_offset_seconds, observedAt, "next"),
  };
}

/* ── Fetching ─────────────────────────────────────────────────────── */

function buildUrl(sites: readonly ConditionSite[]): string {
  const params = new URLSearchParams({
    latitude:  sites.map((s) => s.latitude).join(","),
    longitude: sites.map((s) => s.longitude).join(","),
    current: "temperature_2m,weather_code,wind_speed_10m,wind_direction_10m",
    hourly: "snowfall",
    // One past day and two forecast days bracket the current hour widely
    // enough that both 24 h snow windows are always fully covered.
    past_days: "1",
    forecast_days: "2",
    timezone: "auto",
  });
  return `${FORECAST_ENDPOINT}?${params.toString()}`;
}

/**
 * Fetches every site in one request. Resolves to a map keyed by site id; a
 * site Open-Meteo answered unusably is simply absent from the map, so one bad
 * reading never blanks the other cards. Throws `WeatherUnavailableError` when
 * the request itself fails, which the caller turns into the unavailable state.
 */
export async function fetchSiteWeather(
  sites: readonly ConditionSite[],
  signal?: AbortSignal,
): Promise<Record<string, SiteWeather>> {
  let response: Response;
  try {
    response = await fetch(buildUrl(sites), { signal });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new WeatherUnavailableError("Could not reach the weather service.");
  }

  if (!response.ok) {
    throw new WeatherUnavailableError(`Weather service responded with ${response.status}.`);
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new WeatherUnavailableError("The weather service returned an unreadable response.");
  }

  // A single coordinate comes back as a bare object; several come back as an
  // array in the order asked for.
  const locations = Array.isArray(body) ? body : [body];
  if (locations.length !== sites.length) {
    throw new WeatherUnavailableError("The weather service returned an unexpected number of sites.");
  }

  const result: Record<string, SiteWeather> = {};
  sites.forEach((site, index) => {
    const parsed = parseLocation(locations[index]);
    if (parsed) result[site.id] = parsed;
  });

  if (Object.keys(result).length === 0) {
    throw new WeatherUnavailableError("The weather service returned no usable readings.");
  }
  return result;
}

/* ── Session cache ────────────────────────────────────────────────
   sessionStorage, not localStorage: conditions should not be days old when a
   visitor returns next week. Every access is wrapped — the API throws outright
   in a privacy-restricted browser, and weather is not worth a crashed page. */

interface CacheEnvelope {
  fetchedAt: number;
  /** Site ids present at write time; a changed roster invalidates the entry. */
  siteIds: string[];
  weather: Record<string, SiteWeather>;
}

export interface CachedWeather {
  fetchedAt: number;
  weather: Record<string, SiteWeather>;
  /** False once older than `CACHE_TTL_MS` — still usable, but worth refreshing. */
  isFresh: boolean;
}

export function readCache(sites: readonly ConditionSite[]): CachedWeather | null {
  let serialized: string | null;
  try {
    serialized = window.sessionStorage.getItem(CACHE_KEY);
  } catch {
    return null;
  }
  if (!serialized) return null;

  try {
    const envelope = JSON.parse(serialized) as CacheEnvelope;
    if (
      !isFiniteNumber(envelope?.fetchedAt) ||
      !Array.isArray(envelope.siteIds) ||
      typeof envelope.weather !== "object" || envelope.weather === null
    ) {
      return null;
    }
    if (envelope.siteIds.join(",") !== sites.map((s) => s.id).join(",")) return null;

    return {
      fetchedAt: envelope.fetchedAt,
      weather: envelope.weather,
      isFresh: Date.now() - envelope.fetchedAt < CACHE_TTL_MS,
    };
  } catch {
    return null;
  }
}

export function writeCache(
  sites: readonly ConditionSite[],
  weather: Record<string, SiteWeather>,
  fetchedAt: number,
): void {
  const envelope: CacheEnvelope = { fetchedAt, siteIds: sites.map((s) => s.id), weather };
  try {
    window.sessionStorage.setItem(CACHE_KEY, JSON.stringify(envelope));
  } catch {
    // Storage full or blocked — the data still renders for this visit.
  }
}
