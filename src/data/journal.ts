import type { JournalPost } from "@/types";
import type { Locale } from "@/i18n/config";

/*
 * ─────────────────────────────────────────────────────────────
 * JOURNAL ENTRIES
 * Real stories sit at the top. Sample entries below them hold
 * the layout until more final copy arrives — in BOTH languages.
 * The rest of the app reads only from this file.
 * `gradient` stands in for a cover image until real photography
 * is provided (kept local, no remote assets).
 * `date` is a pre-formatted display string, written the way each
 * language writes a date.
 * ─────────────────────────────────────────────────────────────
 */
const en: JournalPost[] = [
  {
    id: "notes-from-the-north",
    tag: "JOURNEY REPORT",
    title: "Notes from the North",
    excerpt:
      "A week of ski touring between Narvik and the Lofoten Islands, where the way to the mountain almost always begins at the water.",
    date: "April 2025",
    readTime: 8,
    image: "/images/exp-fjords.png",
    alt: "Norbert standing on a Norwegian summit with fjords below",
    gradient: "from-[#16263c] via-[#22374f] to-[#101c2e]",
    author: "Dr. Norbert Hölzl",
    relatedJourneyId: "lofoten-2027",
    lead:
      "A week of ski touring between Narvik and the Lofoten Islands, between sky and sea. Five summits, each with a strong character of its own, boat rides and impressions that stay with you. Notes from the north of Norway, where the way to the mountain almost always begins at the water.",
    sections: [
      {
        heading: "Arriving in Narvik – a place with history",
        paragraphs: [
          "The week begins in a simple panorama lodge high above the bay of Narvik. Below, the water lies dark between the slopes, above, the clouds move through, and the view reaches far enough to let the pace of the journey fall away. Narvik was, and still is, a place of military importance, which draws us to the well curated war museum, with the hope that people learn from history. Anyone coming from the Alps needs this first evening to arrive. Packs are sorted, equipment is checked, the group sits together and talks about what lies ahead. Weather and the condition of the group decide which tours we do.",
          "We take the chance while we have it and set our sights on Storfjellet on the first touring day, at 1633 metres the highest mountain of the week and an honest way in. A long, steady ascent, a summit with a wide view across the Narvikfjell, the striking alpine mountain country between Narvik and the Ofotfjord. A day that says a lot about the group. Afterwards everyone knows how the others walk, how they ski and what they pay attention to. For a week spent together that is worth more than any round of introductions.",
        ],
      },
      {
        heading: "The cabin by the sea",
        paragraphs: [
          "On the third day we move on to Svolvær. Our quarters are a cosy cabin right by the sea: a wood stove, wet skins drying over the heater, boots in the hallway, and in the evening we hear the waves rolling against the stones. Places like this do something to a group. Conversation comes more easily, people share what they have without thinking about it, and a sense of community grows on its own, without anyone having to organise it.",
        ],
      },
      {
        heading: "The way to the mountain leads across the water",
        paragraphs: [
          "In the Lofoten Islands the boat belongs to ski touring the way the skin belongs to the ski. Many approaches are hard to reach by land, so part of the journey is combined, and one of our participants takes the role of skipper and drops the group off at the shore. These crossings are among the quietest moments of the day, early in the morning and late in the evening, each accompanied by the first and the last of the sun: the steady chug of the engine, sea eagles above the rock faces, with luck the fluke of a whale, and eventually a track that really does start at zero metres. Climbing from the waterline changes how altitude feels. It is real.",
        ],
      },
      {
        heading: "Five summits and many decisions",
        paragraphs: [
          "From Svolvær the other signature tours lie right outside the door. Geitgallien at 1085 metres is the most striking of them and calls for good timing and a head for heights. Store Trolltinden at 1010 metres leads through steep, selective terrain well away from the usual routes. It rewards you with complete quiet and great energy on the summit: we get a sense of the forces at work on rock and ice up here when the weather turns. Rundfjellet at 803 metres and Molheia at 830 metres are shorter and all the finer in the descent, because the long days in early April leave room for a second and a third line. Stortinden stays lower than all the others at 731 metres and still offers one of the widest views of the week.",
          "The numbers say little here. The weather in the north has a say, the avalanche situation has a say, and the group has a say. I only bring in my assessment and make it transparent; the responsibility for the day stays with each individual. In the morning we talk about the conditions, along the way we reassess, and we turn around when it does not feel right. Turning back is not a lost day, it is part of the craft. This is an attitude we have taken to heart: mountaineering on your own responsibility, safety as a shared task, respect for nature and for the limits of the others.",
        ],
      },
      {
        heading: "Down days are not lost days",
        paragraphs: [
          "There are days when the mountain stays shut. For those, the Lofoten Islands offer endless beaches with pale sand and water in a turquoise you would not expect this far north. Add sunsets that stretch over hours and colour the whole horizon. Standing barefoot in the Atlantic with a mug of hot coffee, watching the sun go down, you soon notice that the day is a full one, even without a summit. Taking nature into account also means accepting its pace.",
        ],
      },
      {
        heading: "Between cod and pancakes",
        paragraphs: [
          "Cooking and enjoying our food is our physical anchor. Some evenings we go for the local kitchen, for cod, fish soup and whatever the harbour has to offer. On others the group cooks for itself, without great recipes, but with everyone in the small kitchen. Both have their place. Self-catering keeps the week grounded and affordable, the local kitchen brings you to the people who live here all year round.",
        ],
      },
      {
        heading: "Stillness on the summit",
        paragraphs: [
          "On the summit it usually goes very quiet: the view drops straight down to the fjord, behind it the open sea, and over all of it that long northern light. Rarely is it so clear that we are only passing through. In those minutes nobody talks about altitude gained. What remains is a mixture of energy and gratitude that is hard to explain and that carries the whole effort: the journey, the early starts, the hours of climbing. Suddenly it all makes sense.",
        ],
      },
      {
        heading: "Next season",
        paragraphs: [
          "The tours will be offered again next spring in the same form: starting in Narvik, then moving to Svolvær and the cabin by the sea, and from there the tours, depending on weather and fitness, reached by car and/or by boat to the approaches. Solid ascent technique, confident skiing in terrain away from groomed pistes and the fitness for four to six hours of ascent are required. Everything else is discussed on site.",
          "Anyone who would like to join next spring is best advised to get in touch early. The group is deliberately kept small, so that experience, sustainability and community fit together. The weeks between 20 March and 10 April 2026 are available for booking. Closed, entirely private groups are also possible.",
        ],
      },
    ],
    takeaway:
      "A week later the group skis differently than on the first day, and they feel the terrain. In the end, that is the real gain.",
  },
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
    sample: true,
    sections: [
      {
        paragraphs: [
          "We left the hut before first light, headlamps carving small circles into a world that had gone completely quiet. There is a particular silence up high in early spring — not empty, but full. The snow holds sound the way still water holds a reflection.",
          "By mid-morning the group had spread out along the ridge, each person moving at their own rhythm. Nobody spoke. For two hours the only sounds were skins gripping snow and the wind rearranging the surface around us.",
          "I have guided this line a dozen times, but that morning I understood again why I keep coming back. The mountain does not ask you to perform. It asks you to pay attention.",
        ],
      },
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
    sample: true,
    sections: [
      {
        paragraphs: [
          "The forecast turned on us two days into the trip. A warm front pushed in, the avalanche bulletin climbed a grade, and the summit we had planned for slipped quietly off the table.",
          "There is always a moment of disappointment when this happens. I have learned to let the group sit with it rather than rush past it. We drank tea, we watched the clouds fold over the col, and we talked about why we had come.",
          "When the window finally opened on our last morning, we skied a lower line in perfect, cold snow. Nobody mentioned the summit again.",
        ],
      },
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
    sample: true,
    sections: [
      {
        paragraphs: [
          "A winter bivouac is never about comfort. It is about the hour after dinner, when the stoves go quiet and the sky opens up so wide it feels like standing at the edge of something.",
          "We built a platform below the shoulder, boiled water until everyone's bottles were warm, and settled in. The temperature dropped fast. Then the stars arrived — not a scattering, but a flood of them.",
          "One of the group, who had spent the whole trip worrying about the cold, lay back and went silent for a long time. In the morning she told me it was the calmest she had felt in years.",
        ],
      },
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
    sample: true,
    sections: [
      {
        paragraphs: [
          "Every snowpack tells a story of the whole season — the early frost, the wind events, the thaw that no one remembers. Part of guiding is teaching people to read that story rather than fear it.",
          "We dug a pit on a sheltered north slope and worked through the layers together, hand hardness by hand hardness. When we found the buried surface hoar everyone had read about, you could see it change from an abstract idea into something real.",
          "We chose a gentler aspect for the descent. It was the right call, and more importantly, everyone understood why.",
        ],
      },
    ],
    takeaway:
      "Good decisions in the mountains are rarely dramatic. They are quiet, early, and made with humility.",
  },
];

const de: JournalPost[] = [
  {
    id: "notes-from-the-north",
    tag: "REISEBERICHT",
    title: "Notizen aus dem Norden",
    excerpt:
      "Eine Skitourenwoche zwischen Narvik und den Lofoten, wo der Weg zum Berg fast immer am Wasser beginnt.",
    date: "April 2025",
    readTime: 8,
    image: "/images/exp-fjords.png",
    alt: "Norbert auf einem norwegischen Gipfel, darunter die Fjorde",
    gradient: "from-[#16263c] via-[#22374f] to-[#101c2e]",
    author: "Dr. Norbert Hölzl",
    relatedJourneyId: "lofoten-2027",
    lead:
      "Eine Skitourenwoche zwischen Narvik und den Lofoten – zwischen Himmel und Meer. Fünf Gipfel, jeder mit einem starken eigenen Charakter, Bootsfahrten und tief bewegende Eindrücke. Notizen aus dem Norden Norwegens, wo der Weg zum Berg fast immer am Wasser beginnt.",
    sections: [
      {
        heading: "Ankommen in Narvik – wir spüren die Geschichte",
        paragraphs: [
          "Die Woche beginnt in einer einfachen Panorama-Lodge hoch über der Bucht von Narvik. Unten liegt das Wasser dunkel zwischen den Hängen, oben ziehen die Wolken vorüber, und der Blick reicht weit genug, um das Tempo der Anreise abzulegen. Früher wie heute ist Narvik militärisch hochrelevant und so zieht es uns auch in das gut kuratierte Weltkriegs Museum, mit der Hoffnung, dass Menschen aus der Geschichte lernen. Wer aus dem Alpenraum kommt, braucht diesen ersten Abend zum Ankommen. Es wird gepackt, das Gerät wird geprüft, die Runde sitzt beisammen und redet über das, was vor ihr liegt. Wetter und Gesundheit der Gruppe bestimmen die Tourenwahl.",
          "Wir packen die Chance beim Schopf und nehmen am ersten Tourentag den Storfjellet ins Visier, mit 1633 Metern der höchste Berg der Woche und ein ehrlicher Einstieg. Ein langer, gleichmäßiger Aufstieg, ein Gipfel mit weitem Blick über den Narvikfjell, das markante alpine Gebirgsland zwischen Narvik und Ofotfjord. Ein Tag, der viel über die Gruppe erzählt. Danach weiß jeder, wie die anderen gehen, wie sie fahren und worauf sie achten. Für eine gemeinsame Woche ist das mehr wert als jede Vorstellungsrunde.",
        ],
      },
      {
        heading: "Die Hütte am Meer",
        paragraphs: [
          "Am dritten Tag wechseln wir nach Svolvær. Das Quartier ist eine gemütliche Hütte direkt am Meer: Holzofen, nasse Felle über der Heizung, Schuhe in der Diele, abends hören wir, wie die Wellen gegen die Steine rollen. Solche Orte machen etwas mit einer Gruppe. Man kommt schneller ins Gespräch, man teilt selbstverständlicher, was da ist und Gemeinschaft entsteht nebenbei, ohne dass jemand sie organisieren müsste.",
        ],
      },
      {
        heading: "Der Weg zum Berg führt übers Wasser",
        paragraphs: [
          "Auf den Lofoten gehört das Boot zur Skitour wie das Fell zum Ski. Viele Zustiege sind über Land kaum zu erreichen, deshalb wird ein Teil der Anfahrt kombiniert und einer unserer Teilnehmer übernimmt als Skipper das Absetzen der Gruppe am Ufer. Diese Fahrten gehören zu den ruhigsten Momenten des Tages, früh morgens und spät abends – jeweils von den ersten und letzten Sonnenstrahlen begleitet: das gleichmäßige Tuckern des Motors, Seeadler über den Felswänden, wenn Du Glück hast eine Walflosse und irgendwann eine Spur, die tatsächlich bei null Metern beginnt. Wer von der Wasserlinie aufsteigt, erlebt Höhenmeter anders: sie sind echt.",
        ],
      },
      {
        heading: "Fünf Gipfel und viele Entscheidungen",
        paragraphs: [
          "Von Svolvær aus liegen die weiteren Signature-Touren vor der Tür. Geitgallien mit 1085 Metern ist der markanteste davon und verlangt ein sauberes Zeitmanagement und Schwindelfreiheit. Store Trolltinden mit 1010 Metern führt durch steiles, selektives Gelände weit abseits der üblichen Routen. Er belohnt mit absoluter Ruhe und toller Energie am Gipfel: wir ahnen, welche Kräfte hier bei schlechtem Wetter an Fels uns Eis wirken. Rundfjellet mit 803 Metern und Molheia mit 830 Metern sind kürzer und dafür umso feiner in der Abfahrt, weil sich eine zweite, dritte Linie an den langen Tagen Anfang April ausgehen. Stortinden bleibt mit 731 Metern unter allen anderen und liefert trotzdem einen der weitesten Blicke der Woche.",
          "Die Zahlen sagen hier wenig. Das Wetter im Norden entscheidet mit, die Lawinensituation entscheidet mit, und die Gruppe entscheidet mit. Ich bringe nur meine Einschätzung ein und mache sie transparent; die Verantwortung für den eigenen Tag bleibt trotzdem bei jedem Einzelnen. Morgens wird über die Lage gesprochen, unterwegs wird neu bewertet, und umgekehrt wird dann, wenn es sich nicht stimmig anfühlt. Ein Umkehrpunkt ist kein verlorener Tag, sondern Teil des Handwerks. Diese Haltung haben wir verinnerlicht: eigenverantwortliches Bergsteigen, Sicherheit als gemeinsame Aufgabe, Respekt vor der Natur und vor den Grenzen der anderen.",
        ],
      },
      {
        heading: "Down-Days sind keine verlorenen Tage",
        paragraphs: [
          "Es gibt Tage, an denen der Berg zubleibt – die Lofoten bieten dafür endlose Strände mit hellem Sand und Wasser in einem Türkis, das man hier oben nicht erwartet. Dazu Sonnenuntergänge, die sich über Stunden hinziehen und den ganzen Horizont durchfärben. Wer barfuß im Atlantik steht und mit einem Becher heißem Kaffee in den Sonnenuntergang blickt, merkt schnell, dass der Tag erfüllt ist, auch ohne Gipfel. Rücksicht auf die Natur heißt hier auch: ihr Tempo annehmen.",
        ],
      },
      {
        heading: "Zwischen Kabeljau und Palatschinken",
        paragraphs: [
          "Essen zu kochen und zu genießen ist unser körperlicher Anker. An manchen Abenden geht es in die lokale Küche, zu Kabeljau, Fischsuppe und dem, was der Hafen gerade hergibt. An anderen kocht die Gruppe selbst, ohne große Rezepte, dafür mit allen in der kleinen Küche. Beides hat seinen Platz. Selbstversorgung hält die Woche bodenständig und bezahlbar, die lokale Küche bringt einen zu den Leuten, die hier das ganze Jahr leben.",
        ],
      },
      {
        heading: "Stille am Gipfel",
        paragraphs: [
          "Am Gipfel wird es meist sehr ruhig: der Blick reicht direkt nach unten zum Fjord, dahinter offenes Meer, und über allem dieses lange nordische Licht. Selten wird einem so deutlich, dass wir nur Durchreisende sind. In diesen Minuten redet niemand über Höhenmeter. Es bleibt eine Mischung aus Energie und Dankbarkeit, die man schwer erklären kann und die den ganzen Aufwand trägt: die Anreise, das frühe Aufstehen, die Stunden im Aufstieg – alles macht plötzlich Sinn.",
        ],
      },
      {
        heading: "Die nächste Saison",
        paragraphs: [
          "Die Touren werden im kommenden Frühjahr in gleicher Form wieder angeboten: Auftakt in Narvik, danach Standortwechsel nach Svolvær in die Hütte am Meer, von dort die Touren je nach Wetter und Kondition jeweils mit dem Auto und / oder Bootsfahrten zu den Zustiegen. Vorausgesetzt werden solide Aufstiegstechnik, sicheres Fahren im Gelände abseits präparierter Pisten und Kondition für vier bis sechs Stunden Aufstieg. Alles Weitere wird vor Ort besprochen.",
          "Wer Lust hat, im nächsten Frühjahr mitzugehen, meldet sich am besten früh. Die Gruppe bleibt bewusst klein, damit Erlebnis, Nachhaltigkeit und Gemeinschaft zusammenpassen. Die Wochen zwischen 20.03. und 10.04.2026 sind buchbar. Es sind auch geschlossene, rein private Gruppen möglich.",
        ],
      },
    ],
    takeaway:
      "Eine Woche später fährt die Gruppe anders Ski als am ersten Tag, und sie fühlen das Gelände. Das ist am Ende der eigentliche Ertrag.",
  },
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
    sample: true,
    sections: [
      {
        paragraphs: [
          "Wir verließen die Hütte vor dem ersten Licht, die Stirnlampen schnitten kleine Kreise in eine Welt, die völlig verstummt war. Im Frühjahr herrscht dort oben eine besondere Stille — nicht leer, sondern voll. Der Schnee hält den Klang, wie stilles Wasser ein Spiegelbild hält.",
          "Am späten Vormittag hatte sich die Gruppe über den Grat verteilt, jede Person im eigenen Rhythmus. Niemand sprach. Zwei Stunden lang waren die einzigen Geräusche die Felle auf dem Schnee und der Wind, der die Oberfläche um uns herum neu ordnete.",
          "Ich habe diese Linie ein Dutzend Mal geführt, doch an jenem Morgen verstand ich wieder, warum ich immer wiederkomme. Der Berg verlangt keine Leistung. Er verlangt Aufmerksamkeit.",
        ],
      },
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
    sample: true,
    sections: [
      {
        paragraphs: [
          "Zwei Tage nach dem Aufbruch drehte die Prognose. Eine Warmfront zog auf, der Lawinenlagebericht stieg um eine Stufe, und der geplante Gipfel verschwand still von der Liste.",
          "In solchen Momenten gibt es immer eine Enttäuschung. Ich habe gelernt, die Gruppe damit sitzen zu lassen, statt darüber hinwegzugehen. Wir tranken Tee, sahen zu, wie sich die Wolken über die Scharte legten, und sprachen darüber, warum wir gekommen waren.",
          "Als sich am letzten Morgen doch noch ein Fenster öffnete, fuhren wir eine tiefere Linie in perfektem, kaltem Schnee. Vom Gipfel sprach niemand mehr.",
        ],
      },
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
    sample: true,
    sections: [
      {
        paragraphs: [
          "Bei einem Winterbiwak geht es nie um Komfort. Es geht um die Stunde nach dem Essen, wenn die Kocher verstummen und sich der Himmel so weit öffnet, dass man am Rand von etwas zu stehen glaubt.",
          "Wir bauten eine Plattform unterhalb der Schulter, kochten Wasser, bis alle Flaschen warm waren, und richteten uns ein. Die Temperatur fiel schnell. Dann kamen die Sterne — kein verstreutes Licht, sondern eine Flut davon.",
          "Eine Teilnehmerin, die sich die ganze Reise über vor der Kälte gesorgt hatte, legte sich zurück und blieb lange still. Am Morgen sagte sie mir, so ruhig habe sie sich seit Jahren nicht gefühlt.",
        ],
      },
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
    sample: true,
    sections: [
      {
        paragraphs: [
          "Jede Schneedecke erzählt die Geschichte einer ganzen Saison — den frühen Frost, die Windereignisse, das Tauwetter, an das sich niemand erinnert. Zum Führen gehört, Menschen beizubringen, diese Geschichte zu lesen, statt sie zu fürchten.",
          "Wir gruben ein Profil an einem geschützten Nordhang und arbeiteten uns gemeinsam durch die Schichten, Handhärte für Handhärte. Als wir den eingeschneiten Oberflächenreif fanden, von dem alle gelesen hatten, konnte man zusehen, wie aus einer abstrakten Idee etwas Wirkliches wurde.",
          "Für die Abfahrt wählten wir eine sanftere Exposition. Es war die richtige Entscheidung — und vor allem verstanden alle, warum.",
        ],
      },
    ],
    takeaway:
      "Gute Entscheidungen in den Bergen sind selten dramatisch. Sie fallen leise, früh und mit Demut.",
  },
];

const journalPosts: Record<Locale, JournalPost[]> = { en, de };

export function getJournalPosts(locale: Locale): JournalPost[] {
  return journalPosts[locale];
}

export function getJournalPost(locale: Locale, id: string): JournalPost | undefined {
  return journalPosts[locale].find((post) => post.id === id);
}

export function getJournalPostIds(): string[] {
  return en.map((post) => post.id);
}
