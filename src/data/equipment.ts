import type { Locale } from "@/i18n/config";

/*
 * ─────────────────────────────────────────────────────────────
 * EQUIPMENT LIST — SKI TOUR / SKI MOUNTAINEERING TOUR
 * Content supplied by the client as a Word document (English) and a
 * PDF (German), both reproduced from the Alpenverein Sektion Graz
 * equipment checklist (version 01/2022) — see `attribution` below.
 * The source is a printed table plus four short prose paragraphs;
 * both have been restructured here into plain data (a comparison
 * table and four bullet-list categories) rather than copied as
 * formatted documents, so the page can render them responsively.
 * Wording is otherwise unchanged from the supplied files.
 * ─────────────────────────────────────────────────────────────
 */

/** A row of the "specific equipment" comparison table. `null` means the
 *  item does not apply to that tour type. */
export interface EquipmentTableRow {
  item: string;
  skiTour: "mandatory" | "recommended" | null;
  skiMountaineeringTour: "mandatory" | "recommended" | null;
  /** e.g. "Rental available" / "Number as agreed". */
  note?: string;
}

/** One of the plain bullet-list sections below the table (Safety
 *  equipment, Navigation, General equipment, Hut overnight stays). */
export interface EquipmentCategory {
  id: string;
  heading: string;
  items: string[];
}

export interface EquipmentList {
  title: string;
  subtitle: string;
  tableHeading: string;
  columns: { item: string; skiTour: string; skiMountaineeringTour: string; note: string };
  legend: { mandatory: string; recommended: string };
  protectiveEquipmentNote: string;
  categories: EquipmentCategory[];
  attribution: string;
}

const tableRowsEn: EquipmentTableRow[] = [
  { item: "Ski touring boots", skiTour: "mandatory", skiMountaineeringTour: "mandatory" },
  { item: "Ski poles", skiTour: "mandatory", skiMountaineeringTour: "mandatory" },
  { item: "Ski helmet", skiTour: "mandatory", skiMountaineeringTour: "mandatory" },
  { item: "Ski goggles", skiTour: "mandatory", skiMountaineeringTour: "mandatory" },
  { item: "Touring skis and climbing skins", skiTour: "mandatory", skiMountaineeringTour: "mandatory" },
  { item: "Ski crampons", skiTour: "mandatory", skiMountaineeringTour: "mandatory" },
  {
    item: "Avalanche transceiver, probe, shovel",
    skiTour: "mandatory",
    skiMountaineeringTour: "mandatory",
    note: "Rental available",
  },
  { item: "Avalanche airbag backpack", skiTour: "recommended", skiMountaineeringTour: "recommended" },
  {
    item: "Climbing harness",
    skiTour: null,
    skiMountaineeringTour: "recommended",
    note: "Rental available",
  },
  {
    item: "HMS locking carabiner",
    skiTour: null,
    skiMountaineeringTour: "mandatory",
    note: "Number as agreed",
  },
  {
    item: "Snap-gate carabiner",
    skiTour: null,
    skiMountaineeringTour: "recommended",
    note: "Number as agreed",
  },
  { item: "Accessory cord 6–7 mm, 1.5 m / 5 m", skiTour: null, skiMountaineeringTour: "mandatory" },
  { item: "Sewn sling, 1.20 m", skiTour: null, skiMountaineeringTour: "mandatory" },
  {
    item: "Crampons, fitted to boots",
    skiTour: null,
    skiMountaineeringTour: "mandatory",
    note: "Rental available",
  },
  {
    item: "Ice axe",
    skiTour: null,
    skiMountaineeringTour: "mandatory",
    note: "Rental available",
  },
];

const tableRowsDe: EquipmentTableRow[] = [
  { item: "Skitourenschuhe", skiTour: "mandatory", skiMountaineeringTour: "mandatory" },
  { item: "Skistöcke", skiTour: "mandatory", skiMountaineeringTour: "mandatory" },
  { item: "Skihelm", skiTour: "mandatory", skiMountaineeringTour: "mandatory" },
  { item: "Skibrille", skiTour: "mandatory", skiMountaineeringTour: "mandatory" },
  { item: "Tourenski und Steigfelle", skiTour: "mandatory", skiMountaineeringTour: "mandatory" },
  { item: "Harscheisen", skiTour: "mandatory", skiMountaineeringTour: "mandatory" },
  {
    item: "LVS-Gerät, Sonde, Schaufel",
    skiTour: "mandatory",
    skiMountaineeringTour: "mandatory",
    note: "Verleih möglich",
  },
  { item: "Airbag-Rucksack", skiTour: "recommended", skiMountaineeringTour: "recommended" },
  {
    item: "Klettergurt",
    skiTour: null,
    skiMountaineeringTour: "recommended",
    note: "Verleih möglich",
  },
  {
    item: "HMS Karabiner mit Verschlusssicherung",
    skiTour: null,
    skiMountaineeringTour: "mandatory",
    note: "Anzahl nach Absprache",
  },
  {
    item: "Schnappkarabiner",
    skiTour: null,
    skiMountaineeringTour: "recommended",
    note: "Anzahl nach Absprache",
  },
  { item: "Reep Schnur 6–7 mm, 1,5 m / 5 m", skiTour: null, skiMountaineeringTour: "mandatory" },
  { item: "Bandschlinge 1,20 m vernäht", skiTour: null, skiMountaineeringTour: "mandatory" },
  {
    item: "Steigeisen, angepasst",
    skiTour: null,
    skiMountaineeringTour: "mandatory",
    note: "Verleih möglich",
  },
  {
    item: "Eispickel",
    skiTour: null,
    skiMountaineeringTour: "mandatory",
    note: "Verleih möglich",
  },
];

const categoriesEn: EquipmentCategory[] = [
  {
    id: "safety",
    heading: "Safety equipment",
    items: [
      "Bivouac bag (for 2 people)",
      "First aid kit with emergency foil blanket",
      "Personal medication",
      "Headlamp (with red flashing mode)",
      "Mobile phone (with alpenvereinaktiv.com)",
    ],
  },
  {
    id: "navigation",
    heading: "Navigation",
    items: ["Map, topo, route description", "Optional: compass, altimeter, GPS"],
  },
  {
    id: "general",
    heading: "General equipment",
    items: [
      "Backpack, approx. 30–40 litres",
      "Fleece / windproof layer",
      "Trousers, overtrousers if needed",
      "Gloves, spare gloves if needed, overmitts if needed",
      "Hat",
      "Shell jacket",
      "Sun protection (sunscreen, lip balm, sunglasses, head covering)",
      "Change of clothes",
      "Drinks bottle / thermos flask, at least 1 litre",
      "Alpenverein membership card",
      "Cash",
      "Pocket knife / multi-tool",
    ],
  },
  {
    id: "hut",
    heading: "For overnight stays in a hut",
    items: [
      "Hut sleeping bag liner with pillowcase / sleeping bag",
      "Personal overnight items",
      "Charger / spare batteries / spare power packs for electronic devices",
    ],
  },
];

const categoriesDe: EquipmentCategory[] = [
  {
    id: "safety",
    heading: "Sicherheitsausrüstung",
    items: [
      "Biwaksack (2 Personen)",
      "Erste-Hilfe-Set mit Alu-Decke",
      "Eigene Medikamente",
      "Stirnlampe (mit Rotblinkfunktion)",
      "Mobiltelefon (mit alpenvereinaktiv.com)",
    ],
  },
  {
    id: "navigation",
    heading: "Orientierung",
    items: ["Landkarte, Topo, Tourenbeschreibung", "Optional: Kompass, Höhenmesser, GPS"],
  },
  {
    id: "general",
    heading: "Allgemeine Ausrüstung",
    items: [
      "Rucksack, ca. 30–40 Liter",
      "Fleece / Windstopper",
      "Hose, ev. Überhose",
      "Handschuhe, ev. Ersatzhandschuhe, ev. Überhandschuhe",
      "Mütze",
      "Anorak",
      "Sonnenschutz (Sonnencreme, Lippenschutz, Sonnenbrille, Kopfbedeckung)",
      "Wechselwäsche",
      "Trinkflasche / Thermosflasche, mind. 1 Liter",
      "AV-Ausweis",
      "Bargeld",
      "Taschenmesser / Leatherman",
    ],
  },
  {
    id: "hut",
    heading: "Bei Hüttennächtigung",
    items: [
      "Hüttenschlafsack mit Polsterbezug / Schlafsack",
      "Utensilien für die Nächtigung",
      "Ladegerät / Ersatzbatterien / Ersatzakkus für elektronische Geräte",
    ],
  },
];

const en: EquipmentList = {
  title: "Equipment List",
  subtitle: "Ski Tour / Ski Mountaineering Tour",
  tableHeading: "Specific equipment",
  columns: {
    item: "Specific equipment",
    skiTour: "Ski tour",
    skiMountaineeringTour: "Ski mountaineering tour",
    note: "Other / info",
  },
  legend: { mandatory: "mandatory equipment", recommended: "recommended or depending on the tour" },
  protectiveEquipmentNote:
    "Personal protective equipment must carry UIAA or CE certification and must be undamaged.",
  categories: categoriesEn,
  attribution: "Source: Alpenverein Sektion Graz, equipment checklist, version 01/2022.",
};

const de: EquipmentList = {
  title: "Ausrüstungsliste",
  subtitle: "Skitour / Skihochtour",
  tableHeading: "Spezifische Ausrüstung",
  columns: {
    item: "Spezifische Ausrüstung",
    skiTour: "Skitour",
    skiMountaineeringTour: "Skihochtour",
    note: "Sonstiges / Info",
  },
  legend: { mandatory: "zwingend notwendige Ausrüstung", recommended: "empfohlen bzw. je nach Tour" },
  protectiveEquipmentNote:
    "Persönliche Schutzausrüstung nur mit UIAA- oder CE-Kennzeichnung, keine Beschädigung.",
  categories: categoriesDe,
  attribution: "Quelle: Alpenverein Sektion Graz, Ausrüstungsliste, Stand 01/2022.",
};

const tableRowsByLocale: Record<Locale, EquipmentTableRow[]> = {
  en: tableRowsEn,
  de: tableRowsDe,
};

const listByLocale: Record<Locale, EquipmentList> = { en, de };

export function getEquipmentList(locale: Locale): EquipmentList {
  return listByLocale[locale];
}

export function getEquipmentTableRows(locale: Locale): EquipmentTableRow[] {
  return tableRowsByLocale[locale];
}
