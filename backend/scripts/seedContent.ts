import { openDatabase } from "../src/db/client.js";
import { expeditions, journeyReports, stories } from "../src/db/schema.js";
import { defaultLocale } from "../../src/i18n/config.js";
import { getExpeditions } from "../../src/data/expeditions.js";
import { getJournalPosts } from "../../src/data/journal.js";
import { getJourneyReports } from "../../src/data/journeys.js";

const databaseUrl = process.env.DATABASE_URL ?? "data/norbert.sqlite";
const handle = openDatabase(databaseUrl);

const now = new Date().toISOString();

const seedStories = () => {
  const rows = getJournalPosts(defaultLocale);
  for (const item of rows) {
    handle.db
      .insert(stories)
      .values({
        id: item.id,
        status: "published",
        tagEn: item.tag,
        tagDe: item.tag,
        titleEn: item.title,
        titleDe: item.title,
        excerptEn: item.excerpt,
        excerptDe: item.excerpt,
        dateEn: item.date,
        dateDe: item.date,
        readTime: item.readTime,
        image: item.image ?? null,
        altEn: item.alt ?? null,
        altDe: item.alt ?? null,
        gradient: item.gradient ?? null,
        leadEn: item.lead ?? null,
        leadDe: item.lead ?? null,
        sectionsEn: item.sections,
        sectionsDe: item.sections,
        takeawayEn: item.takeaway ?? null,
        takeawayDe: item.takeaway ?? null,
        author: item.author ?? null,
        relatedJourneyId: item.relatedJourneyId ?? null,
        sample: Boolean(item.sample),
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      })
      .onConflictDoNothing()
      .run();
  }
};

const seedExpeditions = () => {
  const rows = getExpeditions(defaultLocale);
  for (const item of rows) {
    handle.db
      .insert(expeditions)
      .values({
        id: item.id,
        status: "published",
        region: item.region,
        title: item.title,
        days: item.days ?? null,
        difficulty: item.difficulty ?? null,
        image: item.image ?? null,
        altEn: item.alt ?? null,
        altDe: item.alt ?? null,
        gradient: item.gradient ?? null,
        datesEn: item.dates ?? null,
        datesDe: item.dates ?? null,
        eventTitle: item.eventTitle ?? null,
        theme: item.theme ?? null,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      })
      .onConflictDoNothing()
      .run();
  }
};

const seedJourneyReports = () => {
  const rows = getJourneyReports(defaultLocale);
  for (const item of rows) {
    handle.db
      .insert(journeyReports)
      .values({
        id: item.id,
        status: "published",
        leadEn: item.lead,
        leadDe: item.lead,
        factsEn: item.facts,
        factsDe: item.facts,
        sectionsEn: item.sections ?? null,
        sectionsDe: item.sections ?? null,
        takeawayEn: item.takeaway ?? null,
        takeawayDe: item.takeaway ?? null,
        author: item.author ?? null,
        relatedStoryId: item.relatedStoryId ?? null,
        sample: Boolean(item.sample),
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      })
      .onConflictDoNothing()
      .run();
  }
};

try {
  seedExpeditions();
  seedStories();
  seedJourneyReports();
  console.log(`Seeded content rows into ${databaseUrl}`);
} finally {
  handle.close();
}
