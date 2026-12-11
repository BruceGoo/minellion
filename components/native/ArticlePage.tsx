import type { NativeRouteProps } from "@/components/native/registry";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Section, Faq, Closing, Points, inline } from "@/components/Layout";
import { uiStringsFor } from "@/lib/ui-strings";
import Link from "next/link";

/** A reading page in the site's own shell: titled sections, an optional table, the questions, then a way onward. */
export default function ArticlePage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const sections = content.sections ?? [];
  const last = sections[sections.length - 1];
  return (
    <>
      <SiteHeader route={route} content={content} config={config} />
      <main id="main" className="pricing-main">
        <Section id={route.path.split("/").filter(Boolean).join("-") || "page"} level={1} title={content.h1} lead={content.heroText} />
        {sections.map((s, i) => (
          <Section key={s.id} id={s.id} title={s.title} lead={s.body ? inline(s.body) : undefined} band={i % 2 === 1}>
            {s.items?.length ? <Points items={s.items.map((it) => ({ title: it.title, text: it.body ?? "" }))} /> : null}
            {s.table ? (
              <div className="table-wrap">
                <table>
                  {s.table.caption ? <caption>{s.table.caption}</caption> : null}
                  <thead><tr>{s.table.columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
                  <tbody>
                    {s.table.rows.map((r, j) => (
                      <tr key={j}>
                        <th scope="row">{r.cells?.[0]}</th>
                        {r.cells?.slice(1).map((c, k) => <td key={k}>{c}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </Section>
        ))}
        {content.faq?.length ? <Section id="questions" title={t.faqHeading} band><Faq items={content.faq} /></Section> : null}
        <Section id="related" title="From here">
          <ul>
            <li><Link href="/">Minellion Answer Today: today's seven answers, collapsed</Link></li>
            <li><Link href="/answers/">Minellion answers by date</Link></li>
            <li><Link href="/how-scoring-works/">How Minellion scoring works</Link></li>
          </ul>
        </Section>
        <Closing id="back-to-the-dig" title={last?.title ?? "Back to today's answers"}
          line={last?.body ?? "Today's seven prompts are listed collapsed on the home page."}
          action={<Link className="button" href="/">See today's answers</Link>} />
      </main>
      <SiteFooter route={route} config={config} />
    </>
  );
}
