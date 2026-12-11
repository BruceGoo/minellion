// The archive of recorded days (server side, build time): one JSON file per UTC
// date under public/records/, as lib/minellion-record.ts describes. A new day is
// one added file; the /answers index and every /answers/<date> page follow it.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PROMPT_CATEGORIES, type DayRecord } from "./minellion-record";

const RECORDS_DIR = join(process.cwd(), "public", "records");
const DAY_FILE = /^(\d{4}-\d{2}-\d{2})\.json$/;

/** Every recorded UTC date, newest first. */
export function archiveDates(): string[] {
  let names: string[] = [];
  try {
    names = readdirSync(RECORDS_DIR);
  } catch {
    return [];
  }
  return names
    .map((name) => name.match(DAY_FILE)?.[1])
    .filter((date): date is string => Boolean(date))
    .sort()
    .reverse();
}

/** The latest recorded UTC date, or null with no records. */
export function latestArchiveDate(): string | null {
  return archiveDates()[0] ?? null;
}

function isDayRecord(value: unknown): value is DayRecord {
  if (!value || typeof value !== "object") return false;
  const record = value as Partial<DayRecord>;
  return typeof record.date === "string" && Array.isArray(record.prompts);
}

/** One day's record, or null when that date was never recorded. */
export function dayRecord(date: string): DayRecord | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  let raw: string;
  try {
    raw = readFileSync(join(RECORDS_DIR, `${date}.json`), "utf8");
  } catch {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return isDayRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/** A day's record in the game's own prompt order, every category present. */
export function orderedPrompts(record: DayRecord) {
  return PROMPT_CATEGORIES.map(
    (category) => record.prompts.find((p) => p.prompt === category) ?? { prompt: category, answers: [] },
  );
}

/** "December 11, 2026" for a YYYY-MM-DD date (UTC, as the Daily is dated). */
export function dayWords(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  if (!y || !m || !d) return date;
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
}
