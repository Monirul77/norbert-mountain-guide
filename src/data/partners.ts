import type { Partner } from "@/types";
import type { Locale } from "@/i18n/config";

/* Brand names, URLs and logos are the same everywhere; only the description
 * is translated. */
const en: Partner[] = [
  {
    id: "arcteryx",
    name: "Arc'teryx",
    description:
      "Premium technical alpine clothing and gear trusted by professional guides worldwide.",
    url: "https://www.arcteryx.com",
    logo: "/images/logos/partners/arcteryx.png",
  },
  {
    id: "bergfuehrer",
    name: "Bergführer",
    description:
      "The Austrian Association of Mountain and Ski Guides — setting the standard for professional guiding.",
    url: "https://www.bergfuehrer-verband.at",
    logo: "/images/logos/partners/bergfuehrer.png",
  },
  {
    id: "glieshof",
    name: "Glieshof",
    description:
      "Boutique alpine hotel at 1,824 m — a trusted base for expeditions in the Arlberg region.",
    url: "https://www.glieshof.at",
    logo: "/images/logos/partners/glieshof.png",
  },
  {
    id: "kastle",
    name: "Kästle",
    description:
      "Austrian ski manufacturer producing precision alpine and touring skis since 1924.",
    url: "https://www.kastle.com",
    logo: "/images/logos/partners/kastle.png",
  },
  {
    id: "leica",
    name: "Leica",
    description:
      "Precision optical instruments for documentation and navigation in demanding mountain environments.",
    url: "https://www.leica-camera.com",
    logo: "/images/logos/partners/leica.png",
  },
  {
    id: "lensmansgarden",
    name: "Lensmansgarden",
    description:
      "Historic Norwegian mountain estate and expedition base in the Lofoten archipelago.",
    url: "https://www.visitnorway.com",
    logo: "/images/logos/partners/lensmansgarden.png",
  },
  {
    id: "magic-mountain-lodge",
    name: "Magic Mountain Lodge",
    description:
      "Remote alpine lodge and logistical base for ski touring expeditions in the high mountains.",
    url: "https://www.magicmountainlodge.no",
    logo: "/images/logos/partners/magic-mountain-lodge.png",
  },
  {
    id: "peak-performance",
    name: "Peak Performance",
    description:
      "Technical performance clothing engineered for skiing and high-altitude conditions.",
    url: "https://www.peakperformance.com",
    logo: "/images/logos/partners/peak-performance.png",
  },
  {
    id: "petzl",
    name: "Petzl",
    description:
      "Headlamps, helmets, and vertical equipment for safe progression in mountain terrain.",
    url: "https://www.petzl.com",
    logo: "/images/logos/partners/petzl.png",
  },
];

const de: Partner[] = [
  {
    id: "arcteryx",
    name: "Arc'teryx",
    description:
      "Hochwertige technische Alpinbekleidung und Ausrüstung, der Berufsbergführer weltweit vertrauen.",
    url: "https://www.arcteryx.com",
    logo: "/images/logos/partners/arcteryx.png",
  },
  {
    id: "bergfuehrer",
    name: "Bergführer",
    description:
      "Der Österreichische Berg- und Skiführerverband — er setzt den Maßstab für professionelles Führen.",
    url: "https://www.bergfuehrer-verband.at",
    logo: "/images/logos/partners/bergfuehrer.png",
  },
  {
    id: "glieshof",
    name: "Glieshof",
    description:
      "Alpines Boutiquehotel auf 1.824 m — ein bewährter Stützpunkt für Expeditionen in der Arlberg-Region.",
    url: "https://www.glieshof.at",
    logo: "/images/logos/partners/glieshof.png",
  },
  {
    id: "kastle",
    name: "Kästle",
    description:
      "Österreichischer Skihersteller, der seit 1924 präzise Alpin- und Tourenski baut.",
    url: "https://www.kastle.com",
    logo: "/images/logos/partners/kastle.png",
  },
  {
    id: "leica",
    name: "Leica",
    description:
      "Präzise optische Instrumente für Dokumentation und Orientierung in anspruchsvollem Bergumfeld.",
    url: "https://www.leica-camera.com",
    logo: "/images/logos/partners/leica.png",
  },
  {
    id: "lensmansgarden",
    name: "Lensmansgarden",
    description:
      "Historisches norwegisches Berganwesen und Expeditionsbasis im Lofoten-Archipel.",
    url: "https://www.visitnorway.com",
    logo: "/images/logos/partners/lensmansgarden.png",
  },
  {
    id: "magic-mountain-lodge",
    name: "Magic Mountain Lodge",
    description:
      "Abgelegene Alpinlodge und logistische Basis für Skitourenexpeditionen im Hochgebirge.",
    url: "https://www.magicmountainlodge.no",
    logo: "/images/logos/partners/magic-mountain-lodge.png",
  },
  {
    id: "peak-performance",
    name: "Peak Performance",
    description:
      "Technische Performance-Bekleidung, entwickelt für das Skifahren und für große Höhen.",
    url: "https://www.peakperformance.com",
    logo: "/images/logos/partners/peak-performance.png",
  },
  {
    id: "petzl",
    name: "Petzl",
    description:
      "Stirnlampen, Helme und Vertikalausrüstung für sicheres Vorankommen im Berggelände.",
    url: "https://www.petzl.com",
    logo: "/images/logos/partners/petzl.png",
  },
];

const partners: Record<Locale, Partner[]> = { en, de };

export function getPartners(locale: Locale): Partner[] {
  return partners[locale];
}
