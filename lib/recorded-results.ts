import { readFileSync } from "node:fs";
import path from "node:path";
import type { DayRecord } from "@/lib/minellion-record";

export type RecordedResults = { days: number; answers: number; lastDate: string | null };

/** What this site's own archive holds: counted from public/records/ at build time, never typed in. */
export function recordedResults(): RecordedResults {
  let dates: string[] = [];
  try {
    const index = JSON.parse(readFileSync(path.join(process.cwd(), "public", "records", "index.json"), "utf8"));
    dates = Array.isArray(index.dates) ? index.dates.filter((d) => typeof d === "string") : [];
  } catch {
    dates = [];
  }
  let answers = 0;
  let recorded = 0;
  for (const date of dates) {
    try {
      const record = JSON.parse(readFileSync(path.join(process.cwd(), "public", "records", `${date}.json`), "utf8")) as DayRecord;
      answers += (record.prompts ?? []).reduce((n, p) => n + (p.answers?.length ?? 0), 0);
      recorded += 1;
    } catch {}
  }
  const sorted = [...dates].sort();
  return { days: recorded, answers, lastDate: recorded ? sorted[sorted.length - 1] : null };
}
