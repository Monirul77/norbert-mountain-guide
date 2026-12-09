export interface NavItem {
  label: string;
  href: string;
}

export interface Expedition {
  id: string;
  region: string;
  title: string;
  /** Trip length. Omitted for a trip published as a fixed date range instead. */
  days?: number;
  /** Omitted until the guide has graded the trip — never guessed. */
  difficulty?: "Easy" | "Moderate" | "Advanced";
  /** Cover photograph. Omitted until one is supplied; `gradient` stands in. */
  image?: string;
  alt?: string;
  /** Placeholder cover used when no photograph has been supplied yet, as in JournalPost. */
  gradient?: string;
  /** A confirmed date range, worded exactly as the guide supplied it. */
  dates?: string;
  /** Event name for a dated trip (e.g. "Leadership in Distress"). */
  eventTitle?: string;
  /** Event theme for a dated trip (e.g. "Simulate & Transform"). */
  theme?: string;
}

/** A headed block inside a journal story or journey report. */
export interface ArticleFigure {
  src: string;
  alt: string;
  width: number;
  height: number;
  /** Paragraph number after which the figure should appear. */
  afterParagraph: number;
}

export interface ArticleSection {
  heading?: string;
  paragraphs: string[];
  figures?: ArticleFigure[];
}

export interface JournalPost {
  id: string;
  tag: string;
  title: string;
  excerpt: string;
  date: string;
  readTime: number;
  /** Cover photograph. Omitted until one is supplied; `gradient` stands in. */
  image?: string;
  alt?: string;
  gradient: string;
  /** Opening lines shown above the first section. */
  lead?: string;
  /** Story body, split into headed sections. */
  sections: ArticleSection[];
  /** Closing reflection / take-away line shown at the end of the entry. */
  takeaway?: string;
  /** Byline as the author supplied it, without the "written by" prefix. */
  author?: string;
  /** Expedition this story belongs to, when one exists. */
  relatedJourneyId?: string;
  /**
   * True for invented sample copy that holds the layout until a real
   * entry is supplied. Real posts omit this so the chatbot can treat
   * them as a factual record.
   */
  sample?: boolean;
}

/** One labelled figure on a journey report (peaks, season, group size…). */
export interface JourneyFact {
  label: string;
  value: string;
}

/**
 * Long-form report for an expedition detail page. `id` matches
 * `Expedition.id`. A report may carry its own sections, or point at a
 * journal story and reuse that prose so the two pages never drift.
 */
export interface JourneyReport {
  id: string;
  lead: string;
  facts: JourneyFact[];
  sections?: ArticleSection[];
  takeaway?: string;
  author?: string;
  relatedStoryId?: string;
  sample?: boolean;
}

export interface Value {
  id: string;
  icon: string;
  title: string;
  description: string;
}

export interface MapRegion {
  id: string;
  label: string;
  /**
   * Approximate centre of the region in decimal degrees, used only to place a
   * marker on the globe. Not survey data and not navigational.
   */
  lat: number;
  lon: number;
  /** Destination names taken from the site's own expedition data. */
  destinations: string[];
  /** `id` in `conditions.ts`, when that site reports conditions for this region. */
  conditionId?: string;
}

/**
 * A place the Current Conditions section reports on. Everything here is
 * editorial and fixed — the weather itself is fetched at runtime from
 * Open-Meteo and never stored alongside it, so there is nowhere for a stale
 * hand-written temperature to hide.
 */
export interface ConditionSite {
  id: string;
  /** Card heading. */
  location: string;
  /** Verified coordinate of the guided terrain — see src/data/conditions.ts for the source. */
  latitude: number;
  longitude: number;
  /** Names the massif or pass the coordinate sits on, so the reading is attributable. */
  terrain: string;
  /**
   * The official regional avalanche service. Avalanche danger is never
   * derived from weather data here; the card links out to the bulletin.
   *
   * Optional: not every range has one. Japan publishes recreational
   * bulletins for a handful of areas only, so a site outside them carries no
   * link rather than one to a neighbouring range's forecast.
   */
  avalancheForecast?: {
    /** Warning service, as it names itself. */
    service: string;
    /** Forecast region, worded as that service words it. */
    region: string;
    url: string;
  };
}

/** One site's live reading, as returned by Open-Meteo and normalised in src/lib/weather.ts. */
export interface SiteWeather {
  /** Terrain elevation Open-Meteo resolved for the coordinate, in metres. */
  elevationM: number;
  temperatureC: number;
  /** WMO weather interpretation code; `describeWeatherCode` renders it. */
  weatherCode: number;
  windSpeedKmh: number;
  /** Meteorological bearing in degrees — the direction the wind blows from. */
  windDirectionDeg: number;
  /** Model timestamp of the reading, epoch ms. */
  observedAt: number;
  /** The site's UTC offset, for printing `observedAt` in local mountain time. */
  utcOffsetSeconds: number;
  /** Modelled snowfall over the 24 h ending at `observedAt`, cm. `null` if unavailable. */
  recentSnowfallCm: number | null;
  /** Forecast snowfall over the 24 h after `observedAt`, cm. `null` if unavailable. */
  forecastSnowfallCm: number | null;
}

export interface Resource {
  id: string;
  name: string;
  category: string;
  description: string;
  url: string;
  logo: string;
}

export interface Partner {
  id: string;
  name: string;
  description: string;
  url: string;
  logo: string;
}

export interface Credential {
  id: string;
  title: string;
}

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
}

export interface GuideInfoItem {
  id: string;
  /** lucide icon key resolved in the GuideInformation section */
  icon: string;
  title: string;
  body: string;
  /** Optional bullet list (e.g. the standard gear list) */
  items?: string[];
}

export interface DifficultyLevel {
  id: string;
  label: "Easy" | "Moderate" | "Advanced";
  description: string;
}

/**
 * A past-guest quote shown beside the enquiry form.
 *
 * Only quotes Norbert has supplied, with the attribution the guest agreed
 * to. Invented names or wording do not belong here — the enquiry page
 * hides the block when the list is empty.
 */
export interface GuestQuote {
  id: string;
  quote: string;
  /** Guest name and trip, as supplied. */
  attribution: string;
}
