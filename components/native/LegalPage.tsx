import type { NativeRouteProps } from "@/components/native/registry";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Section, Points, Faq, inline } from "@/components/Layout";
import { uiStringsFor } from "@/lib/ui-strings";
import Link from "next/link";

/** Privacy, terms, cookies and refund: one reading page each, in the site's own shell. */
export default function LegalPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const contactHref = config.routes.some((r) => r.path === "/contact") ? "/contact/" : "/";
  const updated = (content as { lastUpdated?: string }).lastUpdated;
  const cta = content.ctas?.[0];
  const faq = content.faq ?? [];
  return (
    <>
      <SiteHeader route={route} content={content} config={config} />
      <main id="main" className="legal-main">
        <Section id="policy" level={1} title={content.h1} lead={content.heroText}>
          {updated ? (
            <p className="legal-updated">
              {t.legalUpdated} <time dateTime={updated}>{updated}</time>
            </p>
          ) : null}
          <p>{inline(content.description)}</p>
        </Section>
        {content.sections.map((s) => (
          <Section key={s.id} id={s.id} title={s.title} lead={s.body} band>
            {s.items?.length ? <ul className="legal-list">{s.items.map((it) => <li key={it.title ?? it.body}>{it.title ? <><strong>{inline(it.title)}</strong> {inline(it.body ?? "")}</> : inline(it.body ?? "")}</li>)}</ul> : null}
            {s.table ? <div className="table-wrap"><table>{s.table.caption ? <caption>{s.table.caption}</caption> : null}<thead><tr>{s.table.columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead><tbody>{s.table.rows.map((r, i) => <tr key={i}>{r.cells.map((c, j) => j === 0 ? <th scope="row" key={j}>{c}</th> : <td key={j}>{c}</td>)}</tr>)}</tbody></table></div> : null}
          </Section>
        ))}
        {faq.length ? <Section id="questions" title={t.faqHeading}><Faq items={faq} /></Section> : null}
        {cta ? (
          <p className="legal-cta">
            <Link className="ss-primary" href={cta.href}>{cta.label}</Link>
          </p>
        ) : (
          <p className="legal-cta">
            <Link className="ss-primary" href={contactHref}>{t.contactReportLink}</Link>
          </p>
        )}
      </main>
      <SiteFooter route={route} content={content} config={config} />
    </>
  );
}
