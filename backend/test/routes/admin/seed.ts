/*
 * Row builders for the admin read-endpoint tests.
 *
 * Deliberately inserted straight into the database rather than posted through
 * the public forms: these tests are about what the read endpoints return, and
 * going through the forms would drag email, the honeypot and the rate limiter
 * into every fixture.
 */
import { randomUUID } from "node:crypto";

import type { DatabaseHandle } from "../../../src/db/client.js";
import {
  feedbackSubmissions,
  registrations,
  skillAssessments,
  waivers,
} from "../../../src/db/schema.js";

/** A fixed base date, so date-range assertions are exact rather than relative. */
export const BASE_DAY = "2026-10-01";

/** `2026-10-01T00:00:00.000Z` plus `dayOffset` days. */
export function dayIso(dayOffset: number, hour = 9): string {
  const base = Date.UTC(2026, 9, 1 + dayOffset, hour, 0, 0, 0);
  return new Date(base).toISOString();
}

/** The slice of a TestApp these builders need. */
interface Seedable {
  database: DatabaseHandle;
}

export async function seedRegistration(
  { database }: Seedable,
  overrides: Partial<typeof registrations.$inferInsert> = {},
) {
  const row = {
    id: randomUUID(),
    createdAt: dayIso(0),
    submissionIp: "203.0.113.9",
    userAgent: "vitest/registration",
    name: "Anna Berger",
    email: "anna@example.at",
    phone: "+43 660 1234567",
    expedition: "Grossglockner",
    preferredDates: "July 2027",
    groupSize: "2",
    experienceLevel: "intermediate",
    message: "Looking forward to it.",
    contactConsent: true,
    ...overrides,
  } satisfies typeof registrations.$inferInsert;

  await database.db.insert(registrations).values(row);
  return row;
}

export async function seedFeedback(
  { database }: Seedable,
  overrides: Partial<typeof feedbackSubmissions.$inferInsert> = {},
) {
  const row = {
    id: randomUUID(),
    createdAt: dayIso(0),
    submissionIp: "203.0.113.10",
    userAgent: "vitest/feedback",
    name: "Felix Berger",
    email: "felix@example.at",
    expedition: "Grossvenediger",
    rating: "5",
    positives: "Patient and precise.",
    improvements: "Nothing.",
    recommend: "yes",
    testimonialConsent: true,
    published: false,
    ...overrides,
  } satisfies typeof feedbackSubmissions.$inferInsert;

  await database.db.insert(feedbackSubmissions).values(row);
  return row;
}

export async function seedSkillAssessment(
  { database }: Seedable,
  overrides: Partial<typeof skillAssessments.$inferInsert> = {},
) {
  const row = {
    id: randomUUID(),
    createdAt: dayIso(0),
    submissionIp: "203.0.113.11",
    userAgent: "vitest/skills",
    name: "Lena Huber",
    email: "lena@example.at",
    ability: "advanced",
    yearsExperience: "6",
    avalancheTraining: "level-2",
    maxElevation: "4000",
    fitness: "good",
    skills: [true, false, true, false, true],
    skillsLabels: ["Crampons", "Ice axe", "Rope work", "Crevasse rescue", "Navigation"],
    notes: "Two Alpine 4000ers last season.",
    ...overrides,
  } satisfies typeof skillAssessments.$inferInsert;

  await database.db.insert(skillAssessments).values(row);
  return row;
}

/** Obviously-fake PDF bytes: a real header, so a content sniff still works. */
export const FAKE_PDF = Buffer.from("%PDF-1.7\nfake waiver pdf\n%%EOF\n", "utf8");

export async function seedWaiver(
  { database }: Seedable,
  overrides: Partial<typeof waivers.$inferInsert> = {},
) {
  const row = {
    id: randomUUID(),
    createdAt: dayIso(0),
    signedAt: dayIso(0),
    submissionIp: "203.0.113.12",
    userAgent: "vitest/waiver",
    participantName: "Anna Berger",
    dateOfBirth: "1991-04-02",
    emergencyContactName: "Felix Berger",
    emergencyContactPhone: "+43 660 7654321",
    // Stand-ins for the real AES-256-GCM output: the point of the tests that
    // use them is that they never leave the database.
    medicalCiphertext: Buffer.from("ciphertext-must-never-be-returned"),
    medicalIv: Buffer.from("iv-must-never-be-returned"),
    medicalTag: Buffer.from("tag-must-never-be-returned"),
    medicalKeyId: "v1",
    medicalPresent: true,
    acknowledgements: [true, true, true, true],
    acknowledgementTexts: [
      "I understand the risks.",
      "I am medically fit.",
      "I will follow the guide's instructions.",
      "I accept the cancellation terms.",
    ],
    signatureTyped: "Anna Berger",
    signedOn: BASE_DAY,
    documentVersion: "waiver-2026-01",
    recordHash: "sha256:record",
    pdfSha256: "sha256:pdf",
    pdfBytes: FAKE_PDF,
    retentionUntil: "2033-10-01",
    ...overrides,
  } satisfies typeof waivers.$inferInsert;

  await database.db.insert(waivers).values(row);
  return row;
}
