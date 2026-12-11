"use client";

import { useEffect, useId, useState } from "react";
import { formatMessage, formatNumber, type UiStrings } from "@/lib/ui-strings";
import { track } from "@/lib/shipsite-events";
import { PROMPT_CATEGORIES, TIERS, tierFor, type DayRecord } from "@/lib/minellion-record";

type Loaded =
  | { kind: "loading" }
  | { kind: "ready"; record: DayRecord; today: string; todayRecorded: boolean }
  | { kind: "error" };

type Index = { dates?: unknown };

export function dayWords(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: "numeric" });
}

async function fetchJson(url: string): Promise<unknown | null> {
  try {
    const res = await fetch(url);
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

function cleanRecord(value: unknown, date: string): DayRecord | null {
  if (!value || typeof value !== "object" || !Array.isArray((value as DayRecord).prompts)) return null;
  const prompts = (value as DayRecord).prompts.slice(0, 7).map((p, i) => ({
    prompt: typeof p?.prompt === "string" && p.prompt ? p.prompt : PROMPT_CATEGORIES[i],
    answers: Array.isArray(p?.answers)
      ? p.answers.filter((a) => a && typeof a.name === "string" && Number.isFinite(a.blocks)).sort((a, b) => b.blocks - a.blocks)
      : [],
  }));
  return { date, prompts };
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function hms(total: number) {
  const s = Math.max(0, total);
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
}

/** The countdown to the next UTC midnight, kept by the clock (a reload shows the same remaining time). */
function Countdown({ t }: { t: UiStrings }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  if (now === null) return <span className="dig-count">{t.countdownLabel}</span>;
  const next = Date.UTC(new Date(now).getUTCFullYear(), new Date(now).getUTCMonth(), new Date(now).getUTCDate() + 1);
  const left = Math.max(0, Math.ceil((next - now) / 1000));
  return (
    <span className="dig-count" data-countdown>
      {t.countdownLabel} <time dateTime={`PT${left}S`}>{hms(left)}</time>
    </span>
  );
}

export function DigTiers() {
  return (
    <ol className="dig-tiers">
      {TIERS.map((tier) => (
        <li key={tier.name} data-tier={tier.name === "One in a Minellion" ? "one" : tier.name.toLowerCase()}>
          <span className="dig-tier-name">{tier.name}</span>
          <span className="dig-tier-range">{tier.min === tier.max ? `${tier.min}` : `${tier.min}\u2013${tier.max}`}</span>
          <span className="dig-tier-bar" aria-hidden="true"><span style={{ width: `${(tier.min / 30) * 100}%` }} /></span>
        </li>
      ))}
    </ol>
  );
}

export function TodaysDig({ t, contactHref, date }: { t: UiStrings; contactHref: string; date?: string }) {
  const uid = useId();
  const [load, setLoad] = useState<Loaded>({ kind: "loading" });
  const [index, setIndex] = useState<string[] | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [shown, setShown] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const today = new Date().toISOString().slice(0, 10) ?? "";
      const base = date ?? today;
      const [list, todays] = await Promise.all([fetchJson("/records/index.json"), fetchJson(`/records/${base}.json`)]);
      const dates = Array.isArray((list as Index)?.dates) ? ((list as Index).dates as unknown[]).filter((d): d is string => typeof d === "string").sort().reverse() : [];
      if (Array.isArray((list as { days?: unknown[] })?.days)) {
        for (const day of (list as { days: unknown[] }).days) if (day && typeof day === "object" && typeof (day as { date?: unknown }).date === "string") dates.push((day as { date: string }).date);
      }
      if (!alive) return;
      setIndex(dates);
const record = cleanRecord(todays, base);
      if (record) return setLoad({ kind: "ready", record, today, todayRecorded: date ? base === today : true });
      if (date) return setLoad(record ? { kind: "ready", record, today, todayRecorded: false } : { kind: "error" });
      const latest = dates.find((d) => d < base) ?? null;
      const earlier = latest ? cleanRecord(await fetchJson(`/records/${latest ?? ""}.json`), latest) : null;
      if (!alive) return;
      setLoad(earlier ? { kind: "ready", record: earlier, today, todayRecorded: false } : { kind: "error" });
    })();
    return () => { alive = false; };
  }, []);

  // The site's event record (one helper, at the moment each happens; never on load): the first reveal of a visit
  // is task_start, a shown panel is task_complete, an opened archive day is archive_open.
  const [started, setStarted] = useState(false);
  const reveal = (i: number, prompt: string, hadAnswers: boolean) => {
    if (open === i) return setOpen(null);
    setOpen(i);
    const date = shownDate ?? "";
    if (!started) {
      setStarted(true);
      track("task_start", { date, prompt_no: i + 1 });
    }
    track("task_complete", { date, prompt_no: i + 1, had_answers: hadAnswers });
  };

  const pickDay = async (date: string) => {
    setOpen(null);
    if (shownDate === date) {
      setShown(null);
      return;
    }
    const record = cleanRecord(await fetchJson(`/records/${date}.json`), date);
    if (record) {
      setShown(date);
      track("archive_open", { date });
      document.getElementById("dig")?.scrollIntoView({ block: "start", behavior: "smooth" });
    }
  };

  const record = load.kind === "ready" ? load.record : null;
  const shownDate = record && (shown ?? record.date);
  const live = load.kind === "ready" && (shownDate === load.record.date && (load.todayRecorded || shown === null));
  const state = load.kind === "loading" ? "idle" : load.kind === "error" ? "error" : "success";

  return (
    <section id="dig" className="dig" data-tool="todays-dig" data-capability="todays-dig" data-operation="tool-spec" data-state={state} aria-label={t.digToolLabel}>
      <div className="dig-bar">
        {load.kind === "loading" ? <span className="dig-day">{t.digStatusLoading}</span> : null}
        {record ? (
          <span className="dig-day" data-dig-day>
            {load.kind === "ready" && !live ? formatMessage(t.digEarlierLine, { date: dayWords(shownDate ?? "") }) : formatMessage(t.todayLine, { date: dayWords(shownDate ?? "") })}
          </span>
        ) : null}
        {live ? <Countdown t={t} /> : null}
      </div>

      {record ? (
        <ol className="dig-rows">
          {record.prompts.map((p, i) => {
            const isOpen = open === i;
            const panelId = `${uid}-p${i}`;
            return (
              <li key={p.prompt} className="dig-row">
                <button
                  type="button"
                  className="shaft-row"
                  data-prompt
                  data-jtbd-action="reveal-prompt"
                  data-prompt-index={i}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => reveal(i, p.prompt, p.answers.length > 0)}
                >
                  <span className="dig-row-n">{formatNumber(i + 1, "en")}</span>
                  <span className="dig-row-name">{p.prompt}</span>
                  <span className="dig-row-tier">{p.answers.length ? `${tierFor(p.answers[0].blocks).name} \u00b7 ${formatMessage(t.digBlocks, { n: formatNumber(p.answers[0].blocks, "en") })}` : t.digNotOut}</span>
                  <span className="dig-row-caret" aria-hidden="true" />
                </button>
                {isOpen ? (
                  <div id={panelId} className="dig-panel panel-in" data-prompt-panel>
                    <p className="dig-panel-title">{t.digRecordedHeading}</p>
                    {p.answers.length ? (
                      <ol className="dig-answers">
                        {p.answers.map((a) => {
                          const tier = tierFor(a.blocks);
                          return (
                            <li key={a.name} className="dig-answer" data-answer-row>
                              <span className="dig-answer-name">{a.name}</span>
                              <span className="dig-answer-tier" data-tier={tier.name === "One in a Minellion" ? "one" : tier.name.toLowerCase()}>{tier.name}</span>
                              <span className="depth-track" aria-hidden="true"><span className="depth-fill tier-stone" style={{ width: `${Math.min(100, (a.blocks / 30) * 100)}%` }} /></span>
                              <span className="dig-answer-blocks">{formatMessage(t.digBlocks, { n: formatNumber(a.blocks, "en") })}</span>
                            </li>
                          );
                        })}
                      </ol>
                    ) : (
                      <p className="dig-panel-empty">{t.digNotOut}</p>
                    )}
                    {p.answers.length ? (
                      <button
                        type="button"
                        className="dig-copy"
                        data-shipsite-export="text"
                        onClick={() => {
                          track("export", { format: "text", date: shownDate ?? "", prompt_no: i + 1 });
                          void navigator.clipboard?.writeText(`${p.prompt}: ${p.answers.map((a) => `${a.name} (${a.blocks})`).join(", ")}`).catch(() => undefined);
                        }}
                      >
                        {t.digCopy}
                      </button>
                    ) : null}
                    <a className="dig-report" href={`${contactHref}?date=${encodeURIComponent(shownDate ?? "")}&prompt=${encodeURIComponent(p.prompt)}`}>{t.digReport}</a>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>
      ) : load.kind === "error" ? (
        <p className="dig-missing">{t.digStatusMissing}</p>
      ) : null}

      {index && index.length ? (
        <nav className="dig-archive" aria-label={t.digArchiveHeading}>
          <p className="dig-archive-title">{t.digArchiveHeading}</p>
          <ul className="dig-days">
            {index.map((date) => (
              <li key={date}>
                <button type="button" className="dig-day-link" data-archive-day={date} aria-pressed={shownDate === date} aria-label={formatMessage(t.digArchiveLink, { date: dayWords(date) })} onClick={() => pickDay(date)}>
                  {dayWords(date)}
                </button>
              </li>
            ))}
          </ul>
        </nav>
          ) : null}
    </section>
  );
}
