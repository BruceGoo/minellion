import type { NativeRouteProps } from "@/components/native/registry";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { HeroTool, Section, Faq, Closing } from "@/components/Layout";
import { DigTiers, TodaysDig } from "@/components/native/TodaysDig";
import { uiStringsFor } from "@/lib/ui-strings";
import { dayWords } from "@/lib/minellion-record";
import { latestStaticRecord } from "@/lib/static-records";
import Link from "next/link";

/** /answer/: the answers archive by date, in the scoring guide's family of sections. */
export default function AnswerPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const sections = content.sections ?? [];
  return (
    <>
      <SiteHeader route={route} content={content} config={config} />
      <main id="main" className="pricing-main">
        {/* The tool is the first screen, right under its H1; the archive's lead sits under it. */}
        <div className="sky-band dig-stage">
          <HeroTool id="answers" title={content.h1} intro={content.heroText}>
            {/* The latest built record is in the first HTML, so the seven rows never wait on a fetch. */}
            <TodaysDig t={t} contactHref="/contact/" initial={latestStaticRecord() ?? undefined} />
          </HeroTool>
        </div>
        {sections.map((s, i) => {
          const table = s.table as { caption?: string; columns?: string[]; rows?: { cells?: string[] }[] } | undefined;
          return (
          <Section key={s.id} id={s.id} title={s.title} band={i % 2 === 1}
            aside={s.id === "date-archive" ? <DigTiers /> : undefined}>
            {s.body ? <p>{s.body}</p> : null}
            {table?.columns?.length && table.rows?.length ? (
              <div className="dig-table-wrap ss-scroll">
                <table className="dig-table">
                  {table.caption ? <caption>{table.caption}</caption> : null}
                  <thead><tr>{table.columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
                  <tbody>
                    {table.rows.map((r, n: number) => (
                      <tr key={n}>
                        <th scope="row">{r.cells?.[0]}</th>
                        {r.cells?.slice(1).map((c, k: number) => <td key={k}>{c}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
            {s.id === "browse-the-archive" ? (
              <ul>
                <li><Link href="/">Today's Minellion answers</Link></li>
                <li><Link href="/how-scoring-works/">How Minellion scoring works: every tier and block</Link></li>
                <li><Link href="/contact/">Report a wrong answer</Link></li>
                {content.ctas?.map((c: { label: string; href: string }) => (
                  <li key={c.href}><Link href={c.href}>{c.label}</Link></li>
                ))}
              </ul>
            ) : null}
          </Section>
          );
        })}
        {/* The questions come last, so the page ends back at the dig. */}
        <Section id="related" title="Beside the archive">
          <ul>
            <li><Link href="/">Minellion Answer Today: today's seven answers, collapsed</Link></li>
            <li><Link href="/how-scoring-works/">How Minellion scoring works</Link></li>
            <li><Link href="/contact/">Send a correction</Link></li>
          </ul>
        </Section>
        {content.faq?.length ? (
          <Section id="questions" title={t.faqHeading} band={sections.length % 2 === 1}>
            <Faq items={content.faq} />
          </Section>
        ) : null}
        <Closing id="back-to-the-dig" title="Back to today's dig"
          line="Open today's seven answers one prompt at a time."
          action={<Link className="ss-primary dig-closing" href="#dig">Open today's answers</Link>}>
        </Closing>
      </main>
      <SiteFooter route={route} config={config} />
    </>
  );
}

/**
 * /answer/<date>/ as a content page (its words in content/answer-<date>.json):
 * the archive's own header, tool, sections, FAQ and footer, in the /answer/ family.
 * The record is read, never invented: a day without public/records/<date>.json
 * shows the tool's own not-recorded line above the copy's account of the day.
 */
export function AnswerDayPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const date = route.path.split("/").filter(Boolean).pop() ?? "";
  const sections = content.sections ?? [];
  return (
    <>
      <SiteHeader route={route} content={content} config={config} />
      <main id="main" className="pricing-main">
        <div className="sky-band dig-stage">
          <HeroTool id="answers" title={content.h1} intro={content.heroText}>
            <TodaysDig t={t} contactHref="/contact/" initialDate={date} />
          </HeroTool>
        </div>
        {sections.map((s, i) => (
          <Section key={s.id} id={s.id} title={s.title} band={i % 2 === 1}>
            {s.body ? <p>{s.body}</p> : null}
            {Array.isArray(s.items) ? (
              <ul>
                {s.items.map((it: unknown, n: number) => (
                  <li key={n}>{typeof it === "string" ? it : (<><strong>{(it as { title?: string }).title}</strong>{(it as { body?: string }).body ? <> — {(it as { body: string }).body}</> : null}</>)}</li>
                ))}
              </ul>
            ) : null}
            {s.id === content.sections[content.sections.length - 1]?.id && content.ctas?.length ? (
              <ul>
                {content.ctas.map((c: { label: string; href: string }) => (
                  <li key={c.href}><Link href={c.href}>{c.label}</Link></li>
                ))}
              </ul>
            ) : null}
          </Section>
        ))}
        <Section id="related" title="Beside this day" band={sections.length % 2 === 1}>
          <ul>
            <li><Link href="/answer/">Minellion answers by date: the whole archive</Link></li>
            <li><Link href="/">Minellion Answer Today: today's seven answers</Link></li>
          </ul>
        </Section>
        {content.faq?.length ? (
          <Section id="questions" title={t.faqHeading} band={sections.length % 2 === 0}>
            <Faq items={content.faq} />
          </Section>
        ) : null}
        <Closing id="back-to-the-archive" title="Back to the answers archive"
          line="Every recorded day, one prompt at a time."
          action={<Link className="button" href="/answer/">Browse the answers archive</Link>}>
        </Closing>
      </main>
      <SiteFooter route={route} config={config} />
    </>
  );
}

/** /answer/<date>/: one recorded day, with its seven prompts collapsed. */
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
          action={<Link className="button" href="/answer/">Browse the answers archive</Link>}>
        </Closing>
      </main>
      <SiteFooter route={route} config={config} />
    </>
  );
}
