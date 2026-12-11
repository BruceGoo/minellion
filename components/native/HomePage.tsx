import type { NativeRouteProps } from "@/components/native/registry";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { DigTiers, TodaysDig } from "@/components/native/TodaysDig";
import { HeroTool, Section, Closing, Faq, Points, inline } from "@/components/Layout";
import { uiStringsFor } from "@/lib/ui-strings";
import Link from "next/link";
import { dayWords } from "@/lib/minellion-record";
import { TrustLine } from "@/components/native/TrustLine";

/** The home: the day's record is the page, set in a shaft of sky and grass. */
export default function HomePage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const contactHref = config.routes.some((r) => r.path === "/contact") ? "/contact/" : "/";
  type Row = { cells?: string[]; sourceUrl?: string };
type CopyTable = { caption?: string; columns?: string[]; rows?: Row[]; lastCheckedAt?: string };
const sections: { id: string; title?: string; body?: string; items?: { title?: string; body?: string }[]; table?: CopyTable }[] = content.sections ?? [];
  const fallbackImage = (config as { ogImage?: string }).ogImage;
  const image = (content as { image?: { src?: string; alt?: string; credit?: string } }).image
    ?? (fallbackImage ? { src: fallbackImage, alt: "Copying the day's recorded answers from the Minellion Answer Today page" } : undefined);
  const revealLabel = content.ctas?.find((c) => c.href === "/")?.label ?? content.ctas?.[0]?.label;

  const copyTable = (table: CopyTable) => (
    <div className="dig-table-wrap">
      {table.lastCheckedAt ? (
        <p className="dig-table-date">{t.checkedOn} <time dateTime={table.lastCheckedAt}>{dayWords(table.lastCheckedAt)}</time></p>
      ) : null}
      <table className="dig-table">
        {table.caption ? <caption>{table.caption}</caption> : null}
        <thead><tr>{table.columns?.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
        <tbody>
          {table.rows?.map((r) => (
            <tr key={r.cells?.[0]}>
              <th scope="row">{r.cells?.[0]}</th>
              <td>{r.cells?.slice(1).map((c) => <span key={c}>{c}</span>)}</td>
              {r.sourceUrl ? <td><a href={r.sourceUrl} target="_blank" rel="noopener noreferrer">{t.sourceLink}</a></td> : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <>
      <SiteHeader route={route} content={content} config={config} />
      <main id="main">
        <div className="sky-band dig-stage">
          <HeroTool id="todays-dig" title={content.h1} intro={content.heroText}>
            <TodaysDig t={t} contactHref={contactHref} />
          </HeroTool>
        </div>

        {sections.map((s) => {
          const list = s.items?.length
            ? <Points key="l" items={s.items.map((it) => ({ title: it.title, text: it.body ?? "" }))} />
            : null;
          if (s.id === "back-to-the-dig") {
            return (
              <Closing key={s.id} id={s.id} title={s.title} line={s.body}
                action={<Link className="ss-primary dig-closing" href="#dig">{revealLabel}</Link>} />
            );
          }
          if (s.id === "offer") {
            return (
              <Section key={s.id} id={s.id} title={s.title} lead={s.body} band>
                <TrustLine />
                <p><Link href="/pricing/">See the free and paid plans</Link></p>
              </Section>
            );
          }
          if (s.id === "more-ways-in") {
            return (
              <Section key={s.id} id={s.id} title={s.title} lead={s.body} band>
                <ul>
                  <li><Link href="/mineillion/">Mineillion: the common misspelling of Minellion</Link></li>
                  <li><Link href="/unlimited/">Minellion Unlimited, the game's repeatable mode</Link></li>
                  <li><Link href="/infinite/">Minellion Infinite, the game's endless mode</Link></li>
                  <li><Link href="/vs-krillion/">Minellion vs Krillion</Link></li>
                  <li><Link href="/answers/">The answers archive by date</Link></li>
                </ul>
              </Section>
            );
          }
          if (s.id === "todays-answers") {
            return (
              <Section key={s.id} id={s.id} title={s.title} lead={s.body} aside={<DigTiers />}>
                {list}
                {s.table ? copyTable(s.table) : null}
                <p><Link href="/answers/">Minellion answers by date: every recorded day, collapsed</Link></p>
              </Section>
            );
          }
          return (
            <Section key={s.id} id={s.id} title={s.title} lead={s.body} band
              aside={image?.src ? (
                <figure className="dig-figure">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={image.src ?? ""} alt={image.alt ?? ""} width={640} height={960} loading="lazy" />
                  {image.credit ? <figcaption>{image.credit}</figcaption> : null}
                </figure>
              ) : undefined}>
              {list}
            </Section>
          );
        })}

        {content.faq?.length ? (
          <Section id="questions" title={t.faqHeading}><Faq items={content.faq} /></Section>
        ) : null}
      </main>
      <SiteFooter route={route} content={content} config={config} />
    </>
  );
}
