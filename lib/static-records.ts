import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { normalizeRecord, type DayRecord } from "./minellion-record";

export type StaticRecord = { record: DayRecord; dates: string[] };

/**
 * The newest record in public/records/, read once at build time so the home
 * page ships its seven prompt buttons in the HTML instead of a "Loading" line.
 * The browser still fetches today's record afterwards and replaces this one.
 */
export function latestStaticRecord(): StaticRecord | null {
  try {
    const dir = path.join(process.cwd(), "public", "records");
    const dates = readdirSync(dir)
      .filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f))
      .map((f) => f.slice(0, -5))
      .sort()
      .reverse();
    const latest = dates[0];
    if (!latest) return null;
    const record = normalizeRecord(JSON.parse(readFileSync(path.join(dir, `${latest}.json`), "utf8")), latest);
    return { record, dates };
  } catch {
    return null;
  }
}
