import type { Expedition } from "@/types";

export const expeditions: Expedition[] = [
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
];
