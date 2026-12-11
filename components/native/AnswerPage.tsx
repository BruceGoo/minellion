import type { NativeRouteProps } from "@/components/native/registry";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Section, Faq } from "@/components/Layout";
import { DigTiers, TodaysDig } from "@/components/native/TodaysDig";
import { uiStringsFor } from "@/lib/ui-strings";
import { dayWords } from "@/lib/minellion-record";
import Link from "next/link";

type ArchiveSection = {
  id: string;
  title?: string;
  body?: string;
  link?: { label: string; href: string };
  after?: string;
};

const SECTION_BODY = (s: ArchiveSection) =>
  s.body ? (
    <p>
      {s.body}
      {s.body && !s.link ? "" : " "}
      {s.link ? <Link href={s.link.href}>{s.link.label}</Link> : null}
      {s.after ?? ""}
    </p>
  ) : null;

/** The archive's own content only: the day list, then what a visitor asks of it, in order. */
export default function AnswerPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const sections = (content.sections ?? []) as ArchiveSection[];
  const contactHref = config.routes.some((r) => r.path.replace(/\/$/, "") === "/contact") ? "/contact/" : "/";
  return (
    <>
      <SiteHeader route={route} content={content} config={config} />
      <main id="main" className="pricing-main">
        <Section id="answers" level={1} title={content.h1} lead={content.heroText} />
        {sections.map((s, i) => (
          <Section key={s.id} id={s.id} title={s.title} band={i % 2 === 1}
            aside={s.id === "date-archive" ? <DigTiers /> : undefined}>
            {s.id === "date-archive" ? (
              <>
                {SECTION_BODY(s)}
                <TodaysDig t={t} contactHref={contactHref} />
                <DayList />
              </>
            ) : null}
            {s.id === "browse-the-archive" ? (
              <>
                {SECTION_BODY(s)}
                <ul>
                  <li><Link href={contactHref}>Report a wrong answer</Link></li>
                </ul>
              </>
            ) : null}
            {s.id !== "date-archive" && s.id !== "browse-the-archive" ? SECTION_BODY(s) : null}
          </Section>
        ))}
        {content.faq?.length ? (
          <Section id="questions" title={t.faqHeading} band={sections.length % 2 === 0}>
            <Faq items={content.faq} />
          </Section>
        ) : null}
        <Section id="where-next" title="Where to go next" band={sections.length % 2 === 1}>
          <ul>
            <li><Link href="/">Today's Minellion answers: all 7 prompts, collapsed</Link></li>
            <li><Link href="/how-scoring-works/">How Minellion scoring works: every tier and its blocks</Link></li>
          </ul>
        </Section>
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
        <li key={d}><Link href={`/answer/${d}/`}>Minellion answers for {dayWords(d)}</Link></li>
      ))}
    </ul>
  ) : <p>No day is recorded yet.</p>;
}

/** /answer/<date>/: one recorded day, with its seven prompts collapsed. */
export function AnswerRecordPage({ route, content, config, date }: NativeRouteProps & { date: string }) {
  const t = uiStringsFor(config.language);
  const contactHref = config.routes.some((r) => r.path.replace(/\/$/, "") === "/contact") ? "/contact/" : "/";
  return (
    <>
      <SiteHeader route={route} content={content} config={config} />
      <main id="main" className="pricing-main">
        <Section id="answers" level={1} title={`Minellion answers for ${dayWords(date)}`}
          lead="All seven prompts of this day, collapsed so nothing is spoiled until you open it." />
        <Section id="record">
          <TodaysDig t={t} contactHref={contactHref} initialDate={date} />
        </Section>
        <Section id="where-next" title="Where to go next" band>
          <ul>
            <li><Link href="/">Back to today's answers</Link></li>
            <li><Link href="/answer/">Browse the answers archive by date</Link></li>
            <li><Link href="/how-scoring-works/">How Minellion scoring works</Link></li>
          </ul>
        </Section>
      </main>
      <SiteFooter route={route} config={config} />
    </>
  );
}
