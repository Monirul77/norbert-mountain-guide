export interface NavItem {
  label: string;
  href: string;
}

export interface Expedition {
  id: string;
  region: string;
  title: string;
  days: number;
  difficulty: "Easy" | "Moderate" | "Advanced";
  image: string;
  alt: string;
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
