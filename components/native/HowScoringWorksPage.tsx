import type { NativeRouteProps } from "@/components/native/registry";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Section, Faq, Closing } from "@/components/Layout";
import { DigTiers } from "@/components/native/TodaysDig";
import { TIERS } from "@/lib/minellion-record";
import { uiStringsFor } from "@/lib/ui-strings";
import Link from "next/link";

const NEIGHBOURS = [
  { href: "/", label: "Today's answers, with each prompt's tier and score" },
  { href: "/pricing/", label: "What the site offers free" },
  { href: "/contact/", label: "Report a wrong answer" },
];

/** Guide: how Minellion scores a prompt, in the pricing page's family of sections. */
export default function HowScoringWorksPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const sections = content.sections ?? [];
  const faq = content.faq ?? [];
  const ctas: { label: string; href: string }[] = content.ctas ?? [];
  return (
    <>
      <SiteHeader route={route} content={content} config={config} />
      <main id="main" className="pricing-main">
        <Section id="scoring" level={1} title={content.h1} lead={content.heroText} />
        {sections.map((s, i) => (
          <Section key={s.id} id={s.id} title={s.title} band={i % 2 === 1}
            aside={s.id === "tier-table" ? <DigTiers /> : undefined}>
            {s.id === "tier-table" ? (
              <div className="dig-table-wrap"><table className="dig-table">
                <thead>
                  <tr><th scope="col">Tier</th><th scope="col">Blocks dug</th></tr>
                </thead>
                <tbody>
                  {TIERS.map((tier) => (
                    <tr key={tier.name}>
                      <th scope="row">{tier.name}</th>
                      <td>{tier.min === tier.max ? `${tier.min}` : `${tier.min}\u2013${tier.max}`}</td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
            ) : null}
            <p>{s.body}</p>
          </Section>
        ))}
        {faq.length ? <Section id="questions" title={t.faqHeading}><Faq items={faq} /></Section> : null}
        <Section id="on-this-site" title="On this site">
          <ul className="legal-list">
            {NEIGHBOURS.map((n) => (
              <li key={n.href}><Link href={n.href} data-related>{n.label}</Link></li>
            ))}
          </ul>
        </Section>
        {ctas.length ? (
          <Closing id="browse" title="Put the tiers to work"
            action={ctas.map((c) => (
              <Link key={c.href} className="ss-primary" href={c.href === "/archive/" ? "/answers/" : c.href}>{c.label}</Link>
            ))} />
        ) : null}
      </main>
      <SiteFooter route={route} content={content} config={config} />
    </>
  );
}
