import type { ExpeditionRecord, JourneyReportRecord, Story } from "../../db/schema.js";

function parseJsonArray<T>(value: T[] | string | null | undefined): T[] | null {
  if (!value) return null;
  if (Array.isArray(value)) return value;
  try {
    let parsed: unknown = JSON.parse(value);
    if (typeof parsed === "string") parsed = JSON.parse(parsed);
    return Array.isArray(parsed) ? (parsed as T[]) : null;
  } catch {
    return null;
  }
}

export function toStoryPublic(row: Story) {
  return {
    ...row,
    sectionsEn: parseJsonArray(row.sectionsEn ?? undefined),
    sectionsDe: parseJsonArray(row.sectionsDe ?? undefined),
    sample: !!row.sample,
  };
}

export function toExpeditionPublic(row: ExpeditionRecord) {
  return row;
}

export function toJourneyReportPublic(row: JourneyReportRecord) {
  return {
    ...row,
    factsEn: parseJsonArray(row.factsEn ?? undefined),
    factsDe: parseJsonArray(row.factsDe ?? undefined),
    sectionsEn: parseJsonArray(row.sectionsEn ?? undefined),
    sectionsDe: parseJsonArray(row.sectionsDe ?? undefined),
    sample: !!row.sample,
  };
}
