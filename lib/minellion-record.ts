// The site's record of one day's Minellion Daily: seven prompts and, for each,
// the answers the owner copied by hand from that day's results screen, deepest
// first. One file per UTC date under /records/<date>.json.

export type RecordedAnswer = { name: string; blocks: number };
export type RecordedPrompt = { prompt: string; answers: RecordedAnswer[] };
export type DayRecord = { date: string; prompts: RecordedPrompt[] };

/** The seven prompt categories the Daily asks, in the game's own order. */
export const PROMPT_CATEGORIES = [
  "Block",
  "Mob",
  "Item",
  "Biome",
  "Structure",
  "Tool",
  "Enchantment",
] as const;

/** The six rarity tiers of the official rules, by block count. Copied as-is. */
export const TIERS: { name: string; min: number; max: number; score: number }[] = [
  { name: "One in a Minellion", min: 30, max: 30, score: 30 },
  { name: "Mythic", min: 20, max: 25, score: 25 },
  { name: "Legendary", min: 16, max: 19, score: 19 },
  { name: "Rare", min: 12, max: 15, score: 15 },
  { name: "Uncommon", min: 8, max: 11, score: 11 },
  { name: "Basic", min: 5, max: 7, score: 7 },
];

/** The deepest answer counts 30 blocks: the depth bar's full scale. */
export const MAX_BLOCKS = 30;

export function tierFor(blocks: number) {
  return TIERS.find((t) => blocks >= t.min && blocks <= t.max) ?? TIERS[TIERS.length - 1];
}

/** Today's UTC date as YYYY-MM-DD. */
export function utcToday(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/** Seconds until the next UTC midnight, when the Daily resets. */
export function secondsToReset(now: Date = new Date()): number {
  const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  return Math.max(0, Math.floor((next - now.getTime()) / 1000));
}

/** An empty record for a date whose file is not published yet. */
export function emptyRecord(date: string): DayRecord {
  return { date, prompts: PROMPT_CATEGORIES.map((prompt) => ({ prompt, answers: [] })) };
}

export function normalizeRecord(value: unknown, date: string): DayRecord {
  if (!value || typeof value !== "object") return emptyRecord(date);
  const prompts = (value as DayRecord).prompts;
  if (!Array.isArray(prompts)) return emptyRecord(date);
  const clean: RecordedPrompt[] = prompts.slice(0, 7).map((p, i) => {
    const answers = Array.isArray(p?.answers)
      ? p.answers
          .filter((a) => a && typeof a.name === "string" && typeof a.blocks === "number")
          .sort((a, b) => b.blocks - a.blocks)
      : [];
    return { prompt: typeof p?.prompt === "string" && p.prompt ? p.prompt : PROMPT_CATEGORIES[i], answers };
  });
  return { date, prompts: clean };
}

/** A date in words: "11 December 2026". */
export function dayWords(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}`;
}
