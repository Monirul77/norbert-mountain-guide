import { openDatabase } from "../src/db/client.js";
import { expeditions, journeyReports, stories } from "../src/db/schema.js";
import { defaultLocale } from "../../src/i18n/config.js";
import { getExpeditions } from "../../src/data/expeditions.js";
import { getJournalPosts } from "../../src/data/journal.js";
import { getJourneyReports } from "../../src/data/journeys.js";

const databaseUrl =
  process.env.DATABASE_URL ?? "postgres://postgres:postgres@localhost:5432/norbert";
const handle = openDatabase(databaseUrl);

const now = new Date().toISOString();

const seedStories = async () => {
  const rows = getJournalPosts(defaultLocale);
  for (const item of rows) {
    await handle.db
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
      .onConflictDoNothing();
  }
};

const seedExpeditions = async () => {
  const rows = getExpeditions(defaultLocale);
  for (const item of rows) {
    await handle.db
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
      .onConflictDoNothing();
  }
};

const seedJourneyReports = async () => {
  const rows = getJourneyReports(defaultLocale);
  for (const item of rows) {
    await handle.db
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
      .onConflictDoNothing();
  }
};

try {
  // Expeditions first: `stories.related_journey_id` carries a foreign key to
  // them, and Postgres enforces it at statement time.
  await seedExpeditions();
  await seedStories();
  await seedJourneyReports();
  console.log(`Seeded content rows into ${handle.url}`);
} finally {
  await handle.close();
}
