// Each published answers record is well formed: 7 prompts, every answer's tier matches its block count.
import { readFile, readdir } from "node:fs/promises";

const dir = "public/records";
let ok = true;
const tiers = [
  ["One in a Minellion", 30, 30],
  ["Mythic", 20, 25],
  ["Legendary", 16, 19],
  ["Rare", 12, 15],
  ["Uncommon", 8, 11],
  ["Basic", 5, 7],
];
const tierFor = (b) => tiers.find(([, lo, hi]) => b >= lo && b <= hi)?.[0] ?? null;

const files = (await readdir(dir)).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort();
const index = JSON.parse(await readFile(dir + "/index.json", "utf8"));
for (let i = 0; i < files.length; i++) {
  const date = files[i].replace(".json", "");
  const rec = JSON.parse(await readFile(dir + "/" + files[i], "utf8"));
  const prompts = rec.prompts ?? rec.days?.[0]?.prompts ?? [];
  const names = prompts.map((p) => p.prompt);
  const seven = prompts.length === 7 && new Set(names).size === 7;
  let bad = null;
  for (const p of prompts) {
    for (const a of p.answers ?? []) {
      if (!Number.isInteger(a.blocks) || !tierFor(a.blocks) || !a.name) bad = `${p.prompt}: ${JSON.stringify(a)}`;
    }
  }
  const listed = Array.isArray(index.dates) && index.dates.includes(date);
  const good = seven && !bad && listed;
  if (!good) ok = false;
  console.log(`MEASURE ${JSON.stringify({ name: "record " + date, ok: good, value: prompts.length, unit: "prompts", detail: bad ?? (listed ? "indexed, tiers match block counts" : "missing from index.json") })}`);
}
process.exit(ok ? 0 : 1);
