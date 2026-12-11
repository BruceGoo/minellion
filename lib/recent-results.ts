// Real proof for the pricing page: the answers this site actually recorded in
// the latest week of its archive. Counted from public/records/, never typed in,
// so the number can only be what the record holds.
import { archiveDates, dayRecord } from "./minellion-archive";

export type RecentResults = { count: number; days: number; until: string } | null;

/** Answers carrying blocks in the newest recorded date and the six days before it. */
export function recentResults(): RecentResults {
  const dates = archiveDates();
  const until = dates[0];
  if (!until) return null;
  const end = Date.UTC(Number(until.slice(0, 4)), Number(until.slice(5, 7)) - 1, Number(until.slice(8, 10)));
  let count = 0;
  let days = 0;
  for (const date of dates) {
    const at = Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)));
    if (end - at > 6 * 86_400_000) continue;
    const record = dayRecord(date);
    if (!record) continue;
    days += 1;
    count += record.prompts.reduce(
      (sum, prompt) => sum + prompt.answers.filter((answer) => answer.blocks > 0).length,
      0,
    );
  }
  return { count, days, until };
}
