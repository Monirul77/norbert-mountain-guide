import type { Expedition } from "@/types";
import type { Locale } from "@/i18n/config";

/*
 * `region` and `difficulty` stay English keys in both locales: `region` joins
 * an expedition to a map region in destinations.ts, and `difficulty` selects a
 * grade's colour. Both are translated at render time through the `regions` and
 * `difficulty` maps in the dictionaries, so a new language needs no change to
 * the data here.
 *
 * Titles are place names and event names supplied by the guide, so they read
 * the same in both languages. Only the date ranges and the photograph alt
 * text are localised.
 */
const en: Expedition[] = [
  {
    id: "mont-blanc",
    region: "ALPS",
    title: "Mont Blanc",
    days: 6,
    difficulty: "Advanced",
    image: "/images/exp-mont-blanc.png",
    alt: "Two alpinists ascending a snowy ridge towards the summit",
  },
  {
    id: "matterhorn",
    region: "ALPS",
    title: "Matterhorn",
    days: 5,
    difficulty: "Advanced",
    image: "/images/exp-matterhorn.png",
    alt: "Guide carving a dynamic turn on steep alpine snow",
  },
  {
    id: "fjords-peaks",
    region: "NORWAY",
    title: "Fjords & Peaks",
    days: 7,
    difficulty: "Moderate",
    image: "/images/exp-fjords.png",
    alt: "Norbert standing on a Norwegian summit with fjords below",
  },
  {
    id: "granite-towers",
    region: "PATAGONIA",
    title: "Granite Towers",
    days: 8,
    difficulty: "Advanced",
    image: "/images/exp-patagonia.png",
    alt: "Norbert on a rocky peak overlooking a dramatic Patagonian valley",
  },
  /*
   * Confirmed 2027 dates and event details supplied by the guide. Dates,
   * event titles and themes are reproduced verbatim. No duration, difficulty
   * grade or photography was supplied for either trip, so those fields are
   * left off rather than guessed — `gradient` stands in for the cover until
   * real photography arrives, exactly as the journal entries do.
   */
  {
    id: "dachstein-2027",
    region: "AUSTRIA",
    title: "Dachstein",
    eventTitle: "Leadership in Distress",
    theme: "Simulate & Transform",
    dates: "27 February – 13 March 2027",
    gradient: "from-[#16263c] via-[#22374f] to-[#101c2e]",
  },
  {
    id: "lofoten-2027",
    region: "NORWAY",
    title: "Lofoten",
    eventTitle: "Sea to Summit",
    theme: "At the Pulse of Nature",
    dates: "20 March – 10 April 2027",
    gradient: "from-[#182c38] via-[#243f4e] to-[#122028]",
  },
];

const de: Expedition[] = [
  {
    id: "mont-blanc",
    region: "ALPS",
    title: "Mont Blanc",
    days: 6,
    difficulty: "Advanced",
    image: "/images/exp-mont-blanc.png",
    alt: "Zwei Alpinisten steigen über einen verschneiten Grat zum Gipfel auf",
  },
  {
    id: "matterhorn",
    region: "ALPS",
    title: "Matterhorn",
    days: 5,
    difficulty: "Advanced",
    image: "/images/exp-matterhorn.png",
    alt: "Bergführer zieht einen dynamischen Schwung im steilen Alpinschnee",
  },
  {
    id: "fjords-peaks",
    region: "NORWAY",
    title: "Fjords & Peaks",
    days: 7,
    difficulty: "Moderate",
    image: "/images/exp-fjords.png",
    alt: "Norbert auf einem norwegischen Gipfel, darunter die Fjorde",
  },
  {
    id: "granite-towers",
    region: "PATAGONIA",
    title: "Granite Towers",
    days: 8,
    difficulty: "Advanced",
    image: "/images/exp-patagonia.png",
    alt: "Norbert auf einem Felsgipfel über einem eindrucksvollen patagonischen Tal",
  },
  {
    id: "dachstein-2027",
    region: "AUSTRIA",
    title: "Dachstein",
    eventTitle: "Leadership in Distress",
    theme: "Simulate & Transform",
    dates: "27. Februar – 13. März 2027",
    gradient: "from-[#16263c] via-[#22374f] to-[#101c2e]",
  },
  {
    id: "lofoten-2027",
    region: "NORWAY",
    title: "Lofoten",
    eventTitle: "Sea to Summit",
    theme: "At the Pulse of Nature",
    dates: "20. März – 10. April 2027",
    gradient: "from-[#182c38] via-[#243f4e] to-[#122028]",
  },
];

const expeditions: Record<Locale, Expedition[]> = { en, de };

export function getExpeditions(locale: Locale): Expedition[] {
  return expeditions[locale];
}

/**
 * Label for an expedition in the registration and feedback dropdowns. A dated
 * event is qualified by its event title so the guide can tell which trip an
 * enquiry means; an undated destination keeps its plain title, as before.
 *
 * Built from the English list in every locale: this string is the value POSTed
 * to the backend, so it must not change with the visitor's language. Titles
 * and event names are the same in both lists anyway, so the dropdown reads
 * identically either way.
 */
export function expeditionOptionValues(): string[] {
  return en.map((expedition) =>
    expedition.eventTitle
      ? `${expedition.title} — ${expedition.eventTitle}`
      : expedition.title,
  );
}
