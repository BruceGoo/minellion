import type { NativeRouteProps } from "@/components/native/registry";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Section, Plans, PlanCard, Faq, Points, inline } from "@/components/Layout";
import { uiStringsFor } from "@/lib/ui-strings";
import Link from "next/link";
import { TrustLine } from "@/components/native/TrustLine";

/** Pricing: the one paid plan beside the free one, what separates them, then the questions. */
export default function PricingPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const sections = content.sections ?? [];
  const plans = sections.find((s) => s.id === "plans");
  const compare = sections.find((s) => s.id === "compare");
  const rest = sections.filter((s) => s.id !== "plans" && s.id !== "compare");
  const forSale = config.publicSalesAllowed !== false;
  const onSale = config.publicSalesAllowed === true;
  const faq = content.faq ?? [];
  return (
    <>
      <SiteHeader route={route} content={content} config={config} />
      <main id="main" className="pricing-main">
        <Section id="plans" level={1} title={content.h1} lead={content.heroText}>
          <Plans>
            {plans?.items?.map((it, i) => (
              <PlanCard
                key={it.title}
                name={it.title}
                price={i === 0 ? "$0" : "$5"}
                period={i === 0 ? undefined : undefined}
                terms={it.body.split(". ")[0] + "."}
                features={it.body.split(". ").slice(1).map((x) => (x.endsWith(".") ? x : x + "."))}
                featured={i === 1}
                action={<span className="pricing-quiet">{i === 0 ? "Free to read" : onSale ? t.pricingOnSale : t.pricingPaused}</span>}
              />
            ))}
          </Plans>
          <TrustLine />
        </Section>
        {compare?.table ? (
          <Section id={compare.id} title={compare.title} lead={compare.body} band>
            <div className="table-wrap">
              <table>
                {compare.table.caption ? <caption>{compare.table.caption}</caption> : null}
                <thead><tr>{compare.table.columns.map((c) => <th key={c} scope="col">{inline(c)}</th>)}</tr></thead>
                <tbody>
                  {compare.table.rows.map((r, i) => (
                    <tr key={i}>
                      <th scope="row">{inline(r.cells[0] ?? "")}</th>
                      {r.cells.slice(1).map((c, j) => <td key={j}>{c === "yes" || c === "included" ? "Included" : inline(c)}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>
        ) : null}
        {rest.map((s) => (
          <Section key={s.id} id={s.id} title={s.title} lead={s.body}>
            {s.items?.length ? <ul className="legal-list">{s.items.map((it) => <li key={it.title ?? it.body}>{it.title ? <><strong>{inline(it.title)}</strong> {inline(it.body ?? "")}</> : inline(it.body ?? "")}</li>)}</ul> : null}
          </Section>
        ))}
        {faq.length ? <Section id="questions" title={t.faqHeading} band><Faq items={faq} /></Section> : null}
        <Section id="ask" title={t.faqHeading === "Questions" ? "Still unsure?" : t.faqHeading}>
          <p><Link className="ss-primary" href="/contact/">{t.contactReportLink}</Link></p>
        </Section>
        <Section id="scoring-guide" title="New to the tiers?">
          <p><Link href="/how-scoring-works/">Read how Minellion scoring works</Link>: the six rarity tiers, what each answer scores, and how the 25-second clock decides it.</p>
        </Section>
      </main>
      <SiteFooter route={route} content={content} config={config} />
    </>
  );
}
