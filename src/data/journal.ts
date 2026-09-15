import type { JournalPost } from "@/types";

/*
 * ─────────────────────────────────────────────────────────────
 * PLACEHOLDER JOURNAL ENTRIES
 * These are sample stories written to match the tone of the site.
 * Replace the objects below with real entries when the client
 * supplies final content — the rest of the app reads only from
 * this file, so no component changes are required.
 * `gradient` stands in for a cover image until real photography
 * is provided (kept local, no remote assets).
 * ─────────────────────────────────────────────────────────────
 */
export const journalPosts: JournalPost[] = [
  {
    id: "solitude-and-silence",
    tag: "TRIP MEMO",
    title: "Solitude and Silence",
    excerpt: "What the mountains taught me about being still.",
    date: "Apr 22, 2024",
    readTime: 5,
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
