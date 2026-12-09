import { z } from "zod";

export const contentStatusSchema = z.enum(["draft", "published", "archived"]);

export const articleFigureSchema = z.object({
  src: z.string().min(1),
  alt: z.string().min(1),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  afterParagraph: z.number().int().positive(),
});

export const articleSectionSchema = z.object({
  heading: z.string().optional(),
  paragraphs: z.array(z.string()),
  figures: z.array(articleFigureSchema).optional(),
});

export const journeyFactSchema = z.object({
  label: z.string(),
  value: z.string(),
});

export const storySchema = z.object({
  id: z.string().optional(),
  status: contentStatusSchema.default("draft"),
  tagEn: z.string().optional().nullable(),
  tagDe: z.string().optional().nullable(),
  titleEn: z.string().min(1),
  titleDe: z.string().min(1),
  excerptEn: z.string().optional().nullable(),
  excerptDe: z.string().optional().nullable(),
  dateEn: z.string().optional().nullable(),
  dateDe: z.string().optional().nullable(),
  readTime: z.number().int().nonnegative().optional().nullable(),
  image: z.string().optional().nullable(),
  altEn: z.string().optional().nullable(),
  altDe: z.string().optional().nullable(),
  gradient: z.string().optional().nullable(),
  leadEn: z.string().optional().nullable(),
  leadDe: z.string().optional().nullable(),
  sectionsEn: z.array(articleSectionSchema).optional().nullable(),
  sectionsDe: z.array(articleSectionSchema).optional().nullable(),
  takeawayEn: z.string().optional().nullable(),
  takeawayDe: z.string().optional().nullable(),
  author: z.string().optional().nullable(),
  relatedJourneyId: z.string().optional().nullable(),
  sample: z.boolean().optional().default(false),
});

export const expeditionSchema = z.object({
  id: z.string().optional(),
  status: contentStatusSchema.default("draft"),
  region: z.string().min(1),
  title: z.string().min(1),
  days: z.number().int().nonnegative().optional().nullable(),
  difficulty: z.enum(["Easy", "Moderate", "Advanced"]).optional().nullable(),
  image: z.string().optional().nullable(),
  altEn: z.string().optional().nullable(),
  altDe: z.string().optional().nullable(),
  gradient: z.string().optional().nullable(),
  datesEn: z.string().optional().nullable(),
  datesDe: z.string().optional().nullable(),
  eventTitle: z.string().optional().nullable(),
  theme: z.string().optional().nullable(),
});

export const journeyReportSchema = z.object({
  id: z.string().optional(),
  status: contentStatusSchema.default("draft"),
  leadEn: z.string().optional().nullable(),
  leadDe: z.string().optional().nullable(),
  factsEn: z.array(journeyFactSchema).optional().nullable(),
  factsDe: z.array(journeyFactSchema).optional().nullable(),
  sectionsEn: z.array(articleSectionSchema).optional().nullable(),
  sectionsDe: z.array(articleSectionSchema).optional().nullable(),
  takeawayEn: z.string().optional().nullable(),
  takeawayDe: z.string().optional().nullable(),
  author: z.string().optional().nullable(),
  relatedStoryId: z.string().optional().nullable(),
  sample: z.boolean().optional().default(false),
});

export type StoryInput = z.infer<typeof storySchema>;
export type ExpeditionInput = z.infer<typeof expeditionSchema>;
export type JourneyReportInput = z.infer<typeof journeyReportSchema>;
