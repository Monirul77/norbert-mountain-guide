/*
 * Compiles the website's content into the chatbot knowledge base.
 *
 * Reads the frontend's data modules directly (they contain only type-only
 * imports, so tsx can load them without resolving the "@/" path alias) and
 * concatenates them with the hand-written prose in knowledge/site-copy.md.
 *
 * Output: src/modules/chat/knowledge.generated.ts
 *
 * The output is committed. That keeps a backend deploy independent of the
 * frontend tree and makes content changes visible in diffs. Re-run with
 * `npm run build:knowledge` whenever src/data/* changes; chat.test.ts fails
 * if the committed file has drifted.
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { defaultLocale } from "../../src/i18n/config.js";
import { getConditionSites } from "../../src/data/conditions.js";
import { getCredentials } from "../../src/data/credentials.js";
import { getExpeditions } from "../../src/data/expeditions.js";
import { getFaqItems } from "../../src/data/faq.js";
import { getEquipmentList } from "../../src/data/equipment.js";
import { getDifficultyLevels, getGuideInfoItems } from "../../src/data/guideInfo.js";
import { getEquipmentList, getEquipmentTableRows } from "../../src/data/equipment.js";
import { getJournalPosts } from "../../src/data/journal.js";
import { getJourneyReports } from "../../src/data/journeys.js";
import { getPartners } from "../../src/data/partners.js";
import { getResources } from "../../src/data/resources.js";
import { getGuestQuotes } from "../../src/data/testimonials.js";
import { getValues } from "../../src/data/values.js";

/*
 * The site content is per-locale since the German translation landed. The
 * chatbot answers in English, so the knowledge base is built from the default
 * locale — the same text these modules exported before they became getters.
 */
const conditionSites = getConditionSites(defaultLocale);
const credentials = getCredentials(defaultLocale);
const expeditions = getExpeditions(defaultLocale);
const faqItems = getFaqItems(defaultLocale);
const difficultyLevels = getDifficultyLevels(defaultLocale);
const equipmentList = getEquipmentList(defaultLocale);
const equipmentTableRows = getEquipmentTableRows(defaultLocale);
const guideInfoItems = getGuideInfoItems(defaultLocale);
const journalPosts = getJournalPosts(defaultLocale);
const journeyReports = getJourneyReports(defaultLocale);
const partners = getPartners(defaultLocale);
const resources = getResources(defaultLocale);
const guestQuotes = getGuestQuotes(defaultLocale);
const values = getValues(defaultLocale);

const here = dirname(fileURLToPath(import.meta.url));
const SITE_COPY_PATH = resolve(here, "../knowledge/site-copy.md");
const OUTPUT_PATH = resolve(here, "../src/modules/chat/knowledge.generated.ts");

/** Strips the HTML comment block the markdown source uses for maintainer notes. */
function stripHtmlComments(markdown: string): string {
  return markdown.replace(/<!--[\s\S]*?-->/g, "").trim();
}

function section(heading: string, body: string): string {
  return `## ${heading}\n\n${body.trim()}\n`;
}

function renderExpeditions(): string {
  const entries = expeditions.map((e) => {
    const lines = [`### ${e.title}${e.eventTitle ? ` — "${e.eventTitle}"` : ""}`];
    lines.push(`- Region: ${e.region}`);
    if (e.theme) lines.push(`- Theme: ${e.theme}`);
    // Absent duration/difficulty are deliberate on the dated 2027 trips. Say so
    // explicitly, or the model will quietly infer a number from the date range.
    lines.push(`- Dates: ${e.dates ?? "no fixed dates published — arranged per enquiry"}`);
    lines.push(`- Duration: ${e.days ? `${e.days} days` : "not published"}`);
    lines.push(`- Difficulty: ${e.difficulty ?? "not graded yet"}`);
    lines.push(`- Page: /expeditions/${e.id}`);
    return lines.join("\n");
  });

  return [
    "Six expeditions are listed on the site. Four are destinations arranged per",
    "enquiry; two are dated 2027 events.",
    "",
    entries.join("\n\n"),
  ].join("\n");
}

function renderDifficulty(): string {
  return [
    "The site grades expeditions on three levels:",
    "",
    ...difficultyLevels.map((d) => `- **${d.label}** — ${d.description}`),
  ].join("\n");
}

function renderEquipment(): string {
  const avalancheRow = equipmentTableRows.find((row) =>
    row.item.toLowerCase().includes("avalanche"),
  );

  return [
    "The site publishes a standard equipment checklist for ski touring and ski",
    "mountaineering.",
    "",
    `- Mandatory safety gear: ${avalancheRow?.item ?? "Avalanche transceiver, probe, shovel"}`,
    "- The checklist also includes skins, crampons, harness, ice axe, and glacier",
    "  kit depending on the tour type.",
    "",
    `- Source: ${equipmentList.attribution}`,
  ].join("\n");
}

function renderGuideInfo(): string {
  return guideInfoItems
    .map((item) => {
      const list = item.items?.length
        ? `\n${item.items.map((i) => `  - ${i}`).join("\n")}`
        : "";
      return `### ${item.title}\n${item.body}${list}`;
    })
    .join("\n\n");
}

function renderFaq(): string {
  return faqItems
    .map((f) => `### ${f.question}\n${f.answer}`)
    .join("\n\n");
}

function renderConditions(): string {
  return [
    "The homepage reports live weather for three areas. Use the",
    "`get_mountain_conditions` tool to read current values — never state weather",
    "from this document.",
    "",
    "Avalanche danger is deliberately NOT computed anywhere on this site or by",
    "this tool. It is a judgement published by a regional warning service. Always",
    "refer people to the official bulletin linked below.",
    "",
    ...conditionSites.map((s) =>
      [
        `### ${s.location} (tool id: \`${s.id}\`)`,
        `- Terrain: ${s.terrain}`,
        // Not every range has a public bulletin. Say so rather than omit the
        // line, so the assistant never implies one exists.
        ...(s.avalancheForecast
          ? [
              `- Avalanche bulletin: ${s.avalancheForecast.service} — ${s.avalancheForecast.region}`,
              `- Bulletin URL: ${s.avalancheForecast.url}`,
            ]
          : [
              "- Avalanche bulletin: none published for this area. Say so plainly and",
              "  point to resort patrol and local guiding advice; never offer a",
              "  neighbouring range's bulletin as if it covered this one.",
            ]),
      ].join("\n"),
    ),
  ].join("\n");
}

function renderJournal(): string {
  const real = journalPosts.filter((p) => !p.sample);
  const samples = journalPosts.filter((p) => p.sample);

  const realBlock = real.length
    ? [
        "These journal entries are published trip notes. Treat them as a factual",
        "record of the weeks they describe.",
        "",
        ...real.map((p) =>
          [
            `### ${p.title} (${p.tag}, ${p.date}, ${p.readTime} min read)`,
            `- Excerpt: ${p.excerpt}`,
            ...(p.lead ? [`- Lead: ${p.lead}`] : []),
            ...(p.takeaway ? [`- Takeaway: ${p.takeaway}`] : []),
            ...(p.author ? [`- Author: ${p.author}`] : []),
            `- Page: /journal/${p.id}`,
            ...(p.relatedJourneyId ? [`- Related journey: /expeditions/${p.relatedJourneyId}`] : []),
            "",
            ...p.sections.flatMap((section) => [
              ...(section.heading ? [`#### ${section.heading}`] : []),
              ...section.paragraphs,
              "",
            ]),
          ].join("\n"),
        ),
      ].join("\n")
    : "";

  const sampleBlock = samples.length
    ? [
        "NOTE: the following journal entries are placeholder sample content.",
        "Summarise their themes if asked, but never present them as a factual",
        "record of a specific trip.",
        "",
        ...samples.map((p) =>
          [
            `### ${p.title} (${p.tag}, ${p.date}, ${p.readTime} min read)`,
            `- Excerpt: ${p.excerpt}`,
            ...(p.takeaway ? [`- Takeaway: ${p.takeaway}`] : []),
            `- Page: /journal/${p.id}`,
          ].join("\n"),
        ),
      ].join("\n")
    : "";

  return [realBlock, sampleBlock].filter(Boolean).join("\n\n");
}

function renderJourneys(): string {
  return [
    "Each expedition card opens a journey report. Sample reports are layout",
    "only — never present their placeholder paragraphs as a real itinerary.",
    "",
    ...journeyReports.map((r) => {
      const lines = [`### Journey report — ${r.id}${r.sample ? " (sample layout)" : ""}`];
      lines.push(`- Lead: ${r.lead}`);
      lines.push(`- Page: /expeditions/${r.id}`);
      if (r.relatedStoryId) lines.push(`- Related story: /journal/${r.relatedStoryId}`);
      for (const fact of r.facts) lines.push(`- ${fact.label}: ${fact.value}`);
      return lines.join("\n");
    }),
  ].join("\n");
}

function renderCredentials(): string {
  return credentials.map((c) => `- ${c.title}`).join("\n");
}

function renderValues(): string {
  return values.map((v) => `- **${v.title}** — ${v.description}`).join("\n");
}

function renderResources(): string {
  return [
    "External tools the site recommends. Link to these rather than paraphrasing",
    "what they currently say.",
    "",
    ...resources.map((r) => `- **${r.name}** (${r.category}) — ${r.description} ${r.url}`),
  ].join("\n");
}

function renderPartners(): string {
  return partners.map((p) => `- **${p.name}** — ${p.description} ${p.url}`).join("\n");
}

function renderGuestQuotes(): string {
  if (guestQuotes.length === 0) {
    return [
      "No guest testimonials have been published on the site. Never invent a",
      "guest quote or attribution. When real quotes are supplied they appear",
      "beside the enquiry form.",
    ].join(" ");
  }

  return [
    "These quotes appear beside the enquiry form. Cite them as written; do not",
    "invent further testimonials.",
    "",
    ...guestQuotes.map((q) => `- "${q.quote}" — ${q.attribution}`),
  ].join("\n");
}

function buildKnowledgeBase(): string {
  const siteCopy = stripHtmlComments(readFileSync(SITE_COPY_PATH, "utf8"));

  return [
    "# Norbert Mountain Guide — site knowledge base",
    "",
    "Everything below is the content of norbertmountainguide's website. It is the",
    "only source of truth available to you. If a fact is not here, the site does",
    "not state it.",
    "",
    siteCopy,
    "",
    section("Expeditions", renderExpeditions()),
    section("Journey reports", renderJourneys()),
    section("Difficulty grades", renderDifficulty()),
    section("Equipment checklist", renderEquipment()),
    section("Guide information and preparation", renderGuideInfo()),
    section("Frequently asked questions", renderFaq()),
    section("Current conditions areas", renderConditions()),
    section("Journal", renderJournal()),
    section("Certifications", renderCredentials()),
    section("Values", renderValues()),
    section("Useful external resources", renderResources()),
    section("Partners", renderPartners()),
    section("Guest quotes", renderGuestQuotes()),
  ].join("\n");
}

const knowledge = buildKnowledgeBase();
const hash = createHash("sha256").update(knowledge).digest("hex").slice(0, 16);

// Escape only what breaks a template literal; the KB is prose with markdown
// tables and quotes, so leaving those untouched keeps the output readable.
// The three characters are built from char codes rather than written as
// literals so this stays legible next to the escaping it performs.
const BACKSLASH = String.fromCharCode(92);
const BACKTICK = String.fromCharCode(96);

const escaped = knowledge
  .split(BACKSLASH)
  .join(BACKSLASH + BACKSLASH)
  .split(BACKTICK)
  .join(BACKSLASH + BACKTICK)
  .split("${")
  .join(BACKSLASH + "${");

const file = `/*
 * GENERATED FILE — DO NOT EDIT BY HAND.
 *
 * Produced by scripts/build-knowledge.ts from src/data/*.ts and
 * knowledge/site-copy.md. Run \`npm run build:knowledge\` to regenerate.
 *
 * Source hash: ${hash}
 */

/** The full site content, injected verbatim into the chat system prompt. */
export const KNOWLEDGE_BASE = \`${escaped}\`;

/** Short digest of the source content, asserted by the freshness test. */
export const KNOWLEDGE_HASH = "${hash}";

/**
 * The conditions areas, as structured data for the get_mountain_conditions
 * tool. Emitted from the same src/data/conditions.ts the prose above is built
 * from, so the coordinates the tool queries can never drift from the ones the
 * website renders.
 */
export interface ChatConditionSite {
  id: string;
  location: string;
  latitude: number;
  longitude: number;
  terrain: string;
  /** Absent where no service publishes a bulletin for the area. */
  avalancheService?: string;
  avalancheRegion?: string;
  avalancheUrl?: string;
}

export const CONDITION_SITES: readonly ChatConditionSite[] = ${JSON.stringify(
    conditionSites.map((s) => ({
      id: s.id,
      location: s.location,
      latitude: s.latitude,
      longitude: s.longitude,
      terrain: s.terrain,
      // Omitted entirely where there is no bulletin, so a consumer that
      // forgets to check gets `undefined` rather than a misleading string.
      avalancheService: s.avalancheForecast?.service,
      avalancheRegion: s.avalancheForecast?.region,
      avalancheUrl: s.avalancheForecast?.url,
    })),
    null,
    2,
  )} as const;
`;

writeFileSync(OUTPUT_PATH, file, "utf8");

const approxTokens = Math.round(knowledge.length / 4);
console.log(`✓ knowledge.generated.ts written`);
console.log(`  ${knowledge.length.toLocaleString()} chars (~${approxTokens.toLocaleString()} tokens)`);
console.log(`  hash ${hash}`);
