import type { GuideInfoItem, DifficultyLevel } from "@/types";

/*
 * ─────────────────────────────────────────────────────────────
 * PLACEHOLDER GUIDE INFORMATION
 * Sample copy written to match the tone of the site so the
 * Preparation section looks complete. Replace the text below with
 * the client's final policy details, protocols and gear list.
 * `icon` values map to lucide icons in GuideInformation.tsx.
 * ─────────────────────────────────────────────────────────────
 */
export const guideInfoItems: GuideInfoItem[] = [
  {
    id: "insurance",
    icon: "shield",
    title: "Insurance",
    body:
      "Every expedition is run under professional liability and mountain-rescue insurance. Guests are asked to carry their own travel and alpine-rescue cover — final policy details and recommended providers will be listed here.",
  },
  {
    id: "emergency-protocol",
    icon: "siren",
    title: "Emergency Protocol",
    body:
      "Each trip follows a documented emergency and evacuation plan. Every day begins with a check of communication devices, a defined turnaround time, and a clear plan for reaching help if conditions change.",
  },
  {
    id: "continued-training",
    icon: "graduation",
    title: "Continued Training",
    body:
      "Certifications are kept current every season — avalanche refreshers, wilderness first-aid recertification, and ongoing technical training. The mountains change constantly, and so does the preparation for them.",
  },
  {
    id: "standard-gear-list",
    icon: "backpack",
    title: "Standard Gear List",
    body:
      "A core equipment list is shared before every expedition and tailored to the route. A typical winter kit includes:",
    items: [
      "Mountaineering boots & crampons",
      "Ice axe, harness and helmet",
      "Avalanche transceiver, probe and shovel",
      "Layered technical clothing and shell",
      "Headlamp, gloves and eye protection",
    ],
  },
];

export const difficultyLevels: DifficultyLevel[] = [
  {
    id: "easy",
    label: "Easy",
    description:
      "Gentle terrain and moderate days. Suitable for motivated beginners with a solid base of fitness.",
  },
  {
    id: "moderate",
    label: "Moderate",
    description:
      "Sustained days on varied terrain. Prior alpine experience and good conditioning are recommended.",
  },
  {
    id: "advanced",
    label: "Advanced",
    description:
      "Committing terrain, long days and technical sections. Strong experience and high fitness required.",
  },
];
