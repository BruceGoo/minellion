import type { NativeRouteProps } from "@/components/native/registry";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Section, Faq, Closing } from "@/components/Layout";
import { DigTiers, TodaysDig } from "@/components/native/TodaysDig";
import { uiStringsFor } from "@/lib/ui-strings";
import { dayWords } from "@/lib/minellion-record";
import Link from "next/link";

/** /answers/: the answers archive by date, in the scoring guide's family of sections. */
export default function AnswerPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const sections = content.sections ?? [];
  return (
    <>
      <SiteHeader route={route} content={content} config={config} />
      <main id="main" className="pricing-main">
        <Section id="answers" level={1} title={content.h1} lead={content.heroText} />
        {sections.map((s, i) => (
          <Section key={s.id} id={s.id} title={s.title} band={i % 2 === 1}
            aside={s.id === "date-archive" ? <DigTiers /> : undefined}>
            {s.body ? <p>{s.body}</p> : null}
            {s.id === "date-archive" ? (
              <ul>
                <li><Link href="/unlimited/">Minellion Unlimited, the game's repeatable mode</Link></li>
                <li><Link href="/infinite/">Minellion Infinite, the game's endless mode</Link></li>
                <li><Link href="/vs-krillion/">Minellion vs Krillion</Link></li>
              </ul>
            ) : null}
            {s.id === "date-archive" ? (
              <TodaysDig t={t} contactHref="/contact/" />
            ) : null}
            {s.id === "date-archive" ? <DayList /> : null}
            {s.id === "browse-the-archive" ? (
              <ul>
                <li><Link href="/">Today's Minellion answers</Link></li>
                <li><Link href="/how-scoring-works/">How Minellion scoring works: every tier and block</Link></li>
                <li><Link href="/contact/">Report a wrong answer</Link></li>
              </ul>
            ) : null}
          </Section>
        ))}
        {content.faq?.length ? (
          <Section id="questions" title={t.faqHeading} band={sections.length % 2 === 0}>
            <Faq items={content.faq} />
          </Section>
        ) : null}
        <Section id="related" title="Beside the archive">
          <ul>
            <li><Link href="/">Minellion Answer Today: today's seven answers, collapsed</Link></li>
            <li><Link href="/how-scoring-works/">How Minellion scoring works</Link></li>
            <li><Link href="/contact/">Send a correction</Link></li>
          </ul>
        </Section>
        <Closing id="back-to-the-dig" title="Back to today's dig"
          line="Open today's seven answers one prompt at a time."
          action={<Link className="button" href="/">See today's answers</Link>} />
      </main>
      <SiteFooter route={route} config={config} />
    </>
  );
}

import { readFileSync } from "node:fs";
import path from "node:path";

/** Every day in public/records/, newest first, each linking to its own page. */
export function DayList() {
  let dates: string[] = [];
  try {
    const index = JSON.parse(readFileSync(path.join(process.cwd(), "public", "records", "index.json"), "utf8"));
    dates = Array.isArray(index.dates) ? index.dates : [];
  } catch {}
  const sorted = [...dates].sort().reverse();
  return sorted.length ? (
    <ul className="day-list">
      {sorted.map((d) => (
        <li key={d}><Link href={`/answers/${d}/`}>Minellion answers for {dayWords(d)}</Link></li>
      ))}
    </ul>
  ) : <p>No day is recorded yet.</p>;
}

/** /answers/<date>/: one recorded day, with its seven prompts collapsed. */
export function AnswerRecordPage({ route, content, config, date }: NativeRouteProps & { date: string }) {
  const t = uiStringsFor(config.language);
  return (
    <>
      <SiteHeader route={route} content={content} config={config} />
      <main id="main" className="pricing-main">
        <Section id="answers" level={1} title={`Minellion answers for ${dayWords(date)}`}
          lead="All seven prompts of this day, collapsed so nothing is spoiled until you open it." />
        <Section id="record">
          <TodaysDig t={t} contactHref="/contact/" initialDate={date} />
        </Section>
        <Closing id="more" title="More days"
          line="Every recorded day is in the answers archive."
          action={<Link className="button" href="/answers/">Browse the answers archive</Link>} />
      </main>
      <SiteFooter route={route} config={config} />
    </>
  );
}
