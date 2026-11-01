import type { JourneyReport } from "@/types";
import type { Locale } from "@/i18n/config";

/*
 * Journey reports sit behind the expedition cards. `id` matches
 * `Expedition.id`. Lofoten reuses the journal story so the two pages
 * share one piece of prose. The other reports are sample layouts —
 * replace them when the guide supplies the real trip notes.
 */
const en: JourneyReport[] = [
  {
    id: "lofoten-2027",
    relatedStoryId: "notes-from-the-north",
    author: "Dr. Norbert Hölzl",
    lead:
      "A week of ski touring between Narvik and the Lofoten Islands, between sky and sea. Five summits, each with a strong character of its own, and approaches that almost always begin at the water.",
    facts: [
      { label: "Season", value: "20 March – 10 April" },
      { label: "Start", value: "Narvik, then Svolvær" },
      { label: "Quarters", value: "Cabin by the sea" },
      { label: "Approaches", value: "Car and boat" },
      { label: "Summits", value: "Storfjellet 1633 m · Geitgallien 1085 m · Store Trolltinden 1010 m · Molheia 830 m · Rundfjellet 803 m · Stortinden 731 m" },
      { label: "Needed", value: "Solid ascent technique, confident off-piste skiing, 4–6 hours of ascent" },
      { label: "Group", value: "Kept small; private groups possible" },
    ],
  },
  {
    id: "mont-blanc",
    sample: true,
    lead:
      "A sample journey report, so the layout can be read before the real trip notes arrive. Mont Blanc is offered as a guided alpine week, arranged per enquiry.",
    facts: [
      { label: "Region", value: "Alps" },
      { label: "Duration", value: "6 days" },
      { label: "Grade", value: "Advanced" },
      { label: "Style", value: "Alpine mountaineering" },
    ],
    sections: [
      {
        heading: "The shape of the week",
        paragraphs: [
          "This is placeholder copy for the journey report. When the guide supplies the real notes they replace these paragraphs — in both languages — and nothing else in the page needs to change.",
          "The report opens with the facts of the trip, then the story of the days, then a way to get in touch. Cards on the homepage and the expeditions index already lead here.",
        ],
      },
      {
        heading: "What stays open",
        paragraphs: [
          "Dates, meeting point, hut nights and the exact line are discussed once an enquiry comes in. Nothing on this sample page should be read as a confirmed itinerary.",
        ],
      },
    ],
    takeaway: "A journey report should read like the week itself: clear facts, then the days, then an invitation to talk.",
  },
  {
    id: "matterhorn",
    sample: true,
    lead:
      "A sample journey report for the Matterhorn week. Real trip notes will take the place of this copy.",
    facts: [
      { label: "Region", value: "Alps" },
      { label: "Duration", value: "5 days" },
      { label: "Grade", value: "Advanced" },
      { label: "Style", value: "Alpine mountaineering" },
    ],
    sections: [
      {
        heading: "How a report should read",
        paragraphs: [
          "The journey page is the trip: region, length, grade, and a short account of the days. It is not a booking form and it is not a brochure with invented details.",
          "Until the guide writes the Matterhorn notes, this page holds the layout only.",
        ],
      },
    ],
    takeaway: "Sample copy. The real report will describe the week as it is guided.",
  },
  {
    id: "fjords-peaks",
    sample: true,
    lead:
      "A sample journey report for a week among Norwegian fjords and peaks. For the Narvik–Lofoten notes already written, see the Lofoten journey and the journal story.",
    facts: [
      { label: "Region", value: "Norway" },
      { label: "Duration", value: "7 days" },
      { label: "Grade", value: "Moderate" },
      { label: "Style", value: "Ski touring" },
    ],
    sections: [
      {
        heading: "A holding page",
        paragraphs: [
          "This report is here so the card is no longer a dead end. The full account of a week between Narvik and the Lofoten Islands lives on the Lofoten journey and in the journal.",
        ],
      },
    ],
    takeaway: "Sample copy until this destination has notes of its own.",
  },
  {
    id: "granite-towers",
    sample: true,
    lead:
      "A sample journey report for the Patagonia week. The granite, the weather and the days will be written when the guide supplies them.",
    facts: [
      { label: "Region", value: "Patagonia" },
      { label: "Duration", value: "8 days" },
      { label: "Grade", value: "Advanced" },
      { label: "Style", value: "Alpine mountaineering" },
    ],
    sections: [
      {
        heading: "Waiting for the real notes",
        paragraphs: [
          "Placeholder paragraphs keep the journey layout honest: a lead, a few facts, the story of the days, and a way to enquire. No summit names or hut nights are invented here.",
        ],
      },
    ],
    takeaway: "Sample copy. Replace these lines with the week as it was, or as it will be.",
  },
  {
    id: "dachstein-2027",
    sample: true,
    lead:
      "Leadership in Distress — Simulate & Transform. A dated 2027 programme on the Dachstein. This page holds the report layout until the full brief is supplied.",
    facts: [
      { label: "Region", value: "Austria" },
      { label: "Dates", value: "27 February – 13 March 2027" },
      { label: "Event", value: "Leadership in Distress" },
      { label: "Theme", value: "Simulate & Transform" },
    ],
    sections: [
      {
        heading: "What is confirmed",
        paragraphs: [
          "The dates, the event title and the theme are as the guide supplied them. Duration and a difficulty grade were not given, so they are left off rather than guessed.",
          "The rest of this report is sample layout: a place for the days, the work, and how a closed group can enquire.",
        ],
      },
    ],
    takeaway: "Sample copy around confirmed dates. The programme notes will replace it.",
  },
];

const de: JourneyReport[] = [
  {
    id: "lofoten-2027",
    relatedStoryId: "notes-from-the-north",
    author: "Dr. Norbert Hölzl",
    lead:
      "Eine Skitourenwoche zwischen Narvik und den Lofoten – zwischen Himmel und Meer. Fünf Gipfel, jeder mit einem starken eigenen Charakter, und Zustiege, die fast immer am Wasser beginnen.",
    facts: [
      { label: "Saison", value: "20. März – 10. April" },
      { label: "Auftakt", value: "Narvik, danach Svolvær" },
      { label: "Quartier", value: "Hütte am Meer" },
      { label: "Zustiege", value: "Auto und Boot" },
      { label: "Gipfel", value: "Storfjellet 1633 m · Geitgallien 1085 m · Store Trolltinden 1010 m · Molheia 830 m · Rundfjellet 803 m · Stortinden 731 m" },
      { label: "Voraussetzung", value: "Solide Aufstiegstechnik, sicheres Fahren abseits der Piste, 4–6 Stunden Aufstieg" },
      { label: "Gruppe", value: "Bewusst klein; private Gruppen möglich" },
    ],
  },
  {
    id: "mont-blanc",
    sample: true,
    lead:
      "Ein beispielhafter Reisebericht, damit das Layout lesbar ist, bevor die echten Tourennotizen eintreffen. Mont Blanc wird als geführte Alpinwoche auf Anfrage angeboten.",
    facts: [
      { label: "Region", value: "Alpen" },
      { label: "Dauer", value: "6 Tage" },
      { label: "Schwierigkeit", value: "Anspruchsvoll" },
      { label: "Stil", value: "Alpines Bergsteigen" },
    ],
    sections: [
      {
        heading: "Der Rahmen der Woche",
        paragraphs: [
          "Dies ist Platzhaltertext für den Reisebericht. Wenn der Guide die echten Notizen liefert, ersetzen sie diese Absätze — in beiden Sprachen — und sonst ändert sich an der Seite nichts.",
          "Der Bericht öffnet mit den Fakten der Reise, dann der Geschichte der Tage, dann einem Weg zur Anfrage. Die Karten auf der Startseite und im Expeditionsindex führen bereits hierher.",
        ],
      },
      {
        heading: "Was offen bleibt",
        paragraphs: [
          "Termine, Treffpunkt, Hüttennächte und die genaue Linie werden besprochen, sobald eine Anfrage kommt. Nichts auf dieser Beispielseite ist als festes Programm zu lesen.",
        ],
      },
    ],
    takeaway: "Ein Reisebericht soll sich wie die Woche selbst lesen: klare Fakten, dann die Tage, dann eine Einladung zum Gespräch.",
  },
  {
    id: "matterhorn",
    sample: true,
    lead:
      "Ein beispielhafter Reisebericht für die Matterhorn-Woche. Echte Tourennotizen nehmen den Platz dieses Textes ein.",
    facts: [
      { label: "Region", value: "Alpen" },
      { label: "Dauer", value: "5 Tage" },
      { label: "Schwierigkeit", value: "Anspruchsvoll" },
      { label: "Stil", value: "Alpines Bergsteigen" },
    ],
    sections: [
      {
        heading: "Wie ein Bericht sich lesen soll",
        paragraphs: [
          "Die Reiseseite ist die Tour: Region, Dauer, Schwierigkeit und ein kurzer Bericht der Tage. Sie ist kein Buchungsformular und keine Broschüre mit erfundenen Details.",
          "Bis der Guide die Matterhorn-Notizen schreibt, hält diese Seite nur das Layout.",
        ],
      },
    ],
    takeaway: "Beispieltext. Der echte Bericht wird die Woche so beschreiben, wie sie geführt wird.",
  },
  {
    id: "fjords-peaks",
    sample: true,
    lead:
      "Ein beispielhafter Reisebericht für eine Woche zwischen norwegischen Fjorden und Gipfeln. Die bereits geschriebenen Notizen zu Narvik und den Lofoten stehen beim Lofoten-Bericht und in der Journalgeschichte.",
    facts: [
      { label: "Region", value: "Norwegen" },
      { label: "Dauer", value: "7 Tage" },
      { label: "Schwierigkeit", value: "Mittel" },
      { label: "Stil", value: "Skitour" },
    ],
    sections: [
      {
        heading: "Eine Halteseite",
        paragraphs: [
          "Dieser Bericht ist da, damit die Karte kein totes Ende mehr ist. Der vollständige Bericht einer Woche zwischen Narvik und den Lofoten lebt auf der Lofoten-Reise und im Journal.",
        ],
      },
    ],
    takeaway: "Beispieltext, bis dieses Ziel eigene Notizen hat.",
  },
  {
    id: "granite-towers",
    sample: true,
    lead:
      "Ein beispielhafter Reisebericht für die Patagonien-Woche. Der Granit, das Wetter und die Tage werden geschrieben, wenn der Guide sie liefert.",
    facts: [
      { label: "Region", value: "Patagonien" },
      { label: "Dauer", value: "8 Tage" },
      { label: "Schwierigkeit", value: "Anspruchsvoll" },
      { label: "Stil", value: "Alpines Bergsteigen" },
    ],
    sections: [
      {
        heading: "Warten auf die echten Notizen",
        paragraphs: [
          "Platzhalterabsätze halten das Reiselayout ehrlich: eine Einleitung, ein paar Fakten, die Geschichte der Tage und ein Weg zur Anfrage. Es werden hier keine Gipfelnamen und keine Hüttennächte erfunden.",
        ],
      },
    ],
    takeaway: "Beispieltext. Ersetzen Sie diese Zeilen durch die Woche, wie sie war oder sein wird.",
  },
  {
    id: "dachstein-2027",
    sample: true,
    lead:
      "Leadership in Distress — Simulate & Transform. Ein datiertes Programm 2027 am Dachstein. Diese Seite hält das Berichtslayout, bis das vollständige Briefing vorliegt.",
    facts: [
      { label: "Region", value: "Österreich" },
      { label: "Termine", value: "27. Februar – 13. März 2027" },
      { label: "Veranstaltung", value: "Leadership in Distress" },
      { label: "Thema", value: "Simulate & Transform" },
    ],
    sections: [
      {
        heading: "Was bestätigt ist",
        paragraphs: [
          "Die Daten, der Veranstaltungstitel und das Thema sind so, wie der Guide sie geliefert hat. Dauer und Schwierigkeitsgrad wurden nicht angegeben und deshalb weggelassen, statt geraten.",
          "Der Rest dieses Berichts ist Beispiel-Layout: ein Ort für die Tage, die Arbeit und den Weg, wie eine geschlossene Gruppe anfragen kann.",
        ],
      },
    ],
    takeaway: "Beispieltext um bestätigte Termine. Die Programmnotizen werden ihn ersetzen.",
  },
];

const journeys: Record<Locale, JourneyReport[]> = { en, de };

export function getJourneyReports(locale: Locale): JourneyReport[] {
  return journeys[locale];
}

export function getJourneyReport(locale: Locale, id: string): JourneyReport | undefined {
  return journeys[locale].find((report) => report.id === id);
}

export function getJourneyReportIds(): string[] {
  return en.map((report) => report.id);
}
