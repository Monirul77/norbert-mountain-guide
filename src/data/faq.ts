import type { FAQItem } from "@/types";
import type { Locale } from "@/i18n/config";

const en: FAQItem[] = [
  {
    id: "who-can-join",
    question: "Can I co-create a personalized experience?",
    answer:
      "Yes you can. And you are very much invited to do so. Great things evolve when your desires and needs are being matched with Norbert's insights and experience. \"I am always curious to realize special requests and to match them with my athlete's skills and budget:\"",
  },
  {
    id: "avalanche-experience",
    question: "Do I need avalanche training?",
    answer:
      "For ski touring and winter expeditions, a foundational understanding of avalanche safety (AST Level 1 or equivalent) is strongly recommended. We all will carry full safety equipment and I provide thorough briefings before every day in the field. Dedicated avalanche safety courses can be arranged on request.",
  },
  {
    id: "gear-required",
    question: "What gear is required?",
    answer:
      "Gear lists are tailored to each journey and provided in full after booking. Core items typically include ski mountaineering boots, crampons, ice axe, harness, helmet, and layered technical clothing as well as sun protection and beacon. Guidance on rental, purchase, and testing gear locally is usually part of the preparation process.",
  },
  {
    id: "fitness-level",
    question: "How fit should I be?",
    answer:
      "Depending on the expedition, you should be comfortable hiking 4-8 hours continuously with a 6-8 kg pack and gaining up to 1500 m of altitude a day. Regular training - hiking, running, cycling - started 3–4 months before departure is ideal. I share specific fitness benchmarks and a preparation guide once a date is confirmed.",
  },
  {
    id: "weather-monitoring",
    question: "What's the weather and the snowpack going to be?",
    answer:
      "Nature rules, always. I monitor multiple forecasting services - including YR, Meteoblue, and local mountain weather stations - every day during a guide. All itineraries include buffer program for weather holds. There is never a dull moment during down days. Safety always takes priority over the summit. No mountain goes anywhere.",
  },
];

const de: FAQItem[] = [
  {
    id: "who-can-join",
    question: "Kann ich ein persönliches Erlebnis mitgestalten?",
    answer:
      "Ja, das können Sie. Und Sie sind ausdrücklich dazu eingeladen. Großes entsteht, wenn Ihre Wünsche und Bedürfnisse auf Norberts Gespür und Erfahrung treffen. „Ich bin immer neugierig darauf, besondere Wünsche umzusetzen und sie auf das Können und das Budget meiner Athleten abzustimmen:“",
  },
  {
    id: "avalanche-experience",
    question: "Brauche ich eine Lawinenausbildung?",
    answer:
      "Für Skitouren und Winterexpeditionen wird ein Grundverständnis der Lawinensicherheit (AST Level 1 oder gleichwertig) dringend empfohlen. Wir alle führen die vollständige Sicherheitsausrüstung mit, und ich gebe vor jedem Tag im Gelände ein gründliches Briefing. Eigene Lawinensicherheitskurse können auf Anfrage organisiert werden.",
  },
  {
    id: "gear-required",
    question: "Welche Ausrüstung wird benötigt?",
    answer:
      "Die Ausrüstungslisten sind auf jede Reise zugeschnitten und werden nach der Buchung vollständig bereitgestellt. Zur Grundausstattung gehören üblicherweise Skitourenschuhe, Steigeisen, Eispickel, Gurt, Helm und technische Bekleidung im Lagenprinzip sowie Sonnenschutz und LVS-Gerät. Eine Beratung zu Miete, Kauf und zum Testen der Ausrüstung vor Ort ist in der Regel Teil der Vorbereitung.",
  },
  {
    id: "fitness-level",
    question: "Wie fit sollte ich sein?",
    answer:
      "Je nach Expedition sollten Sie 4-8 Stunden am Stück mit 6-8 kg Gepäck unterwegs sein und bis zu 1500 Höhenmeter am Tag bewältigen können. Ideal ist regelmäßiges Training - Wandern, Laufen, Radfahren - ab 3–4 Monaten vor der Abreise. Sobald ein Termin feststeht, teile ich konkrete Fitness-Richtwerte und einen Vorbereitungsleitfaden.",
  },
  {
    id: "weather-monitoring",
    question: "Wie werden Wetter und Schneedecke sein?",
    answer:
      "Die Natur bestimmt, immer. Während einer Führung verfolge ich täglich mehrere Prognosedienste - darunter YR, Meteoblue und lokale Bergwetterstationen. Alle Programme enthalten Puffer für Schlechtwettertage. An diesen Tagen wird es nie langweilig. Sicherheit steht immer über dem Gipfel. Kein Berg läuft davon.",
  },
];

const faqItems: Record<Locale, FAQItem[]> = { en, de };

export function getFaqItems(locale: Locale): FAQItem[] {
  return faqItems[locale];
}
