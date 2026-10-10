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

export interface JournalPost {
  id: string;
  tag: string;
  title: string;
  excerpt: string;
  date: string;
  readTime: number;
  gradient: string;
  /** Full sample story body — paragraphs. Placeholder until real posts are supplied. */
  body: string[];
  /** Closing reflection / take-away line shown at the end of the entry. */
  takeaway: string;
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
   * marker on the schematic locator. Not survey data and not navigational.
   */
  lat: number;
  lon: number;
  /** Destination names taken from the site's own expedition data. */
  destinations: string[];
  /** `id` in `conditions.ts`, when a sample report exists for this region. */
  conditionId?: string;
}

export interface WeatherCondition {
  id: string;
  location: string;
  temperature: string;
  snow: string;
  wind: string;
  avalanche: "Low" | "Moderate" | "High" | "Extreme";
  updated: string;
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
