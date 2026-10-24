import type { JournalPost } from "@/types";
import type { Locale } from "@/i18n/config";

/*
 * ─────────────────────────────────────────────────────────────
 * PLACEHOLDER JOURNAL ENTRIES
 * These are sample stories written to match the tone of the site.
 * Replace the objects below with real entries when the client
 * supplies final content — in BOTH languages. The rest of the app
 * reads only from this file, so no component changes are required.
 * `gradient` stands in for a cover image until real photography
 * is provided (kept local, no remote assets).
 * `date` is a pre-formatted display string, written the way each
 * language writes a date.
 * ─────────────────────────────────────────────────────────────
 */
const en: JournalPost[] = [
  {
    id: "solitude-and-silence",
    tag: "TRIP MEMO",
    title: "Solitude and Silence",
    excerpt: "What the mountains taught me about being still.",
    date: "Apr 22, 2024",
    readTime: 5,
    image: "/images/LOF1.jpg",
    alt: "",
    gradient: "from-[#16263c] via-[#22374f] to-[#101c2e]",
    body: [
      "We left the hut before first light, headlamps carving small circles into a world that had gone completely quiet. There is a particular silence up high in early spring — not empty, but full. The snow holds sound the way still water holds a reflection.",
      "By mid-morning the group had spread out along the ridge, each person moving at their own rhythm. Nobody spoke. For two hours the only sounds were skins gripping snow and the wind rearranging the surface around us.",
      "I have guided this line a dozen times, but that morning I understood again why I keep coming back. The mountain does not ask you to perform. It asks you to pay attention.",
    ],
    takeaway:
      "Stillness is not the absence of movement — it is moving slowly enough to notice where you are.",
  },
  {
    id: "patience-creates-perspective",
    tag: "LESSON LEARNED",
    title: "Patience Creates Perspective",
    excerpt: "Sometimes the journey teaches more than the summit.",
    date: "Mar 18, 2024",
    readTime: 4,
    image: "/images/LOF2.jpg",
    alt: "",
    gradient: "from-[#1e2a3e] via-[#2c3c52] to-[#141f30]",
    body: [
      "The forecast turned on us two days into the trip. A warm front pushed in, the avalanche bulletin climbed a grade, and the summit we had planned for slipped quietly off the table.",
      "There is always a moment of disappointment when this happens. I have learned to let the group sit with it rather than rush past it. We drank tea, we watched the clouds fold over the col, and we talked about why we had come.",
      "When the window finally opened on our last morning, we skied a lower line in perfect, cold snow. Nobody mentioned the summit again.",
    ],
    takeaway:
      "The mountain will still be there next season. Patience is the difference between a story and a statistic.",
  },
  {
    id: "night-under-the-stars",
    tag: "BEHIND THE SCENES",
    title: "A Night Under the Stars",
    excerpt: "Why these simple moments are the richest.",
    date: "Feb 10, 2024",
    readTime: 6,
    image: "/images/LOF4.jpg",
    alt: "",
    gradient: "from-[#1a2140] via-[#252d54] to-[#111629]",
    body: [
      "A winter bivouac is never about comfort. It is about the hour after dinner, when the stoves go quiet and the sky opens up so wide it feels like standing at the edge of something.",
      "We built a platform below the shoulder, boiled water until everyone's bottles were warm, and settled in. The temperature dropped fast. Then the stars arrived — not a scattering, but a flood of them.",
      "One of the group, who had spent the whole trip worrying about the cold, lay back and went silent for a long time. In the morning she told me it was the calmest she had felt in years.",
    ],
    takeaway:
      "The richest moments in the mountains rarely appear on the itinerary. Leave room for them.",
  },
  {
    id: "reading-the-snow",
    tag: "TRIP MEMO",
    title: "Learning to Read the Snow",
    excerpt: "The mountain speaks — if you slow down enough to listen.",
    date: "Jan 27, 2024",
    readTime: 5,
    gradient: "from-[#182c38] via-[#243f4e] to-[#122028]",
    body: [
      "Every snowpack tells a story of the whole season — the early frost, the wind events, the thaw that no one remembers. Part of guiding is teaching people to read that story rather than fear it.",
      "We dug a pit on a sheltered north slope and worked through the layers together, hand hardness by hand hardness. When we found the buried surface hoar everyone had read about, you could see it change from an abstract idea into something real.",
      "We chose a gentler aspect for the descent. It was the right call, and more importantly, everyone understood why.",
    ],
    takeaway:
      "Good decisions in the mountains are rarely dramatic. They are quiet, early, and made with humility.",
  },
];

const de: JournalPost[] = [
  {
    id: "solitude-and-silence",
    tag: "TOURENNOTIZ",
    title: "Einsamkeit und Stille",
    excerpt: "Was mich die Berge über das Stillsein gelehrt haben.",
    date: "22. Apr. 2024",
    readTime: 5,
    image: "/images/LOF1.jpg",
    alt: "",
    gradient: "from-[#16263c] via-[#22374f] to-[#101c2e]",
    body: [
      "Wir verließen die Hütte vor dem ersten Licht, die Stirnlampen schnitten kleine Kreise in eine Welt, die völlig verstummt war. Im Frühjahr herrscht dort oben eine besondere Stille — nicht leer, sondern voll. Der Schnee hält den Klang, wie stilles Wasser ein Spiegelbild hält.",
      "Am späten Vormittag hatte sich die Gruppe über den Grat verteilt, jede Person im eigenen Rhythmus. Niemand sprach. Zwei Stunden lang waren die einzigen Geräusche die Felle auf dem Schnee und der Wind, der die Oberfläche um uns herum neu ordnete.",
      "Ich habe diese Linie ein Dutzend Mal geführt, doch an jenem Morgen verstand ich wieder, warum ich immer wiederkomme. Der Berg verlangt keine Leistung. Er verlangt Aufmerksamkeit.",
    ],
    takeaway:
      "Stille ist nicht die Abwesenheit von Bewegung — sie ist langsam genug zu gehen, um zu bemerken, wo man ist.",
  },
  {
    id: "patience-creates-perspective",
    tag: "GELERNTE LEKTION",
    title: "Geduld schafft Perspektive",
    excerpt: "Manchmal lehrt der Weg mehr als der Gipfel.",
    date: "18. März 2024",
    readTime: 4,
    image: "/images/LOF2.jpg",
    alt: "",
    gradient: "from-[#1e2a3e] via-[#2c3c52] to-[#141f30]",
    body: [
      "Zwei Tage nach dem Aufbruch drehte die Prognose. Eine Warmfront zog auf, der Lawinenlagebericht stieg um eine Stufe, und der geplante Gipfel verschwand still von der Liste.",
      "In solchen Momenten gibt es immer eine Enttäuschung. Ich habe gelernt, die Gruppe damit sitzen zu lassen, statt darüber hinwegzugehen. Wir tranken Tee, sahen zu, wie sich die Wolken über die Scharte legten, und sprachen darüber, warum wir gekommen waren.",
      "Als sich am letzten Morgen doch noch ein Fenster öffnete, fuhren wir eine tiefere Linie in perfektem, kaltem Schnee. Vom Gipfel sprach niemand mehr.",
    ],
    takeaway:
      "Der Berg steht auch nächste Saison noch da. Geduld ist der Unterschied zwischen einer Geschichte und einer Statistik.",
  },
  {
    id: "night-under-the-stars",
    tag: "HINTER DEN KULISSEN",
    title: "Eine Nacht unter den Sternen",
    excerpt: "Warum gerade die einfachen Momente die reichsten sind.",
    date: "10. Feb. 2024",
    readTime: 6,
    image: "/images/LOF4.jpg",
    alt: "",
    gradient: "from-[#1a2140] via-[#252d54] to-[#111629]",
    body: [
      "Bei einem Winterbiwak geht es nie um Komfort. Es geht um die Stunde nach dem Essen, wenn die Kocher verstummen und sich der Himmel so weit öffnet, dass man am Rand von etwas zu stehen glaubt.",
      "Wir bauten eine Plattform unterhalb der Schulter, kochten Wasser, bis alle Flaschen warm waren, und richteten uns ein. Die Temperatur fiel schnell. Dann kamen die Sterne — kein verstreutes Licht, sondern eine Flut davon.",
      "Eine Teilnehmerin, die sich die ganze Reise über vor der Kälte gesorgt hatte, legte sich zurück und blieb lange still. Am Morgen sagte sie mir, so ruhig habe sie sich seit Jahren nicht gefühlt.",
    ],
    takeaway:
      "Die reichsten Momente in den Bergen stehen selten im Programm. Lassen Sie Raum für sie.",
  },
  {
    id: "reading-the-snow",
    tag: "TOURENNOTIZ",
    title: "Den Schnee lesen lernen",
    excerpt: "Der Berg spricht — wenn man langsam genug wird, um zuzuhören.",
    date: "27. Jan. 2024",
    readTime: 5,
    gradient: "from-[#182c38] via-[#243f4e] to-[#122028]",
    body: [
      "Jede Schneedecke erzählt die Geschichte einer ganzen Saison — den frühen Frost, die Windereignisse, das Tauwetter, an das sich niemand erinnert. Zum Führen gehört, Menschen beizubringen, diese Geschichte zu lesen, statt sie zu fürchten.",
      "Wir gruben ein Profil an einem geschützten Nordhang und arbeiteten uns gemeinsam durch die Schichten, Handhärte für Handhärte. Als wir den eingeschneiten Oberflächenreif fanden, von dem alle gelesen hatten, konnte man zusehen, wie aus einer abstrakten Idee etwas Wirkliches wurde.",
      "Für die Abfahrt wählten wir eine sanftere Exposition. Es war die richtige Entscheidung — und vor allem verstanden alle, warum.",
    ],
    takeaway:
      "Gute Entscheidungen in den Bergen sind selten dramatisch. Sie fallen leise, früh und mit Demut.",
  },
];

const journalPosts: Record<Locale, JournalPost[]> = { en, de };

export function getJournalPosts(locale: Locale): JournalPost[] {
  return journalPosts[locale];
}
