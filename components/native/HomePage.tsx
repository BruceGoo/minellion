import type { NativeRouteProps } from "@/components/native/registry";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { DigTiers, TodaysDig } from "@/components/native/TodaysDig";
import { HeroTool, Section, Closing, Faq, Points, inline } from "@/components/Layout";
import { uiStringsFor } from "@/lib/ui-strings";
import Link from "next/link";
import { dayWords } from "@/lib/minellion-record";
import { latestStaticRecord } from "@/lib/static-records";

/** The home: the day's record is the page, set in a shaft of sky and grass. */
export default function HomePage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const initial = latestStaticRecord();
  const contactHref = config.routes.some((r) => r.path === "/contact") ? "/contact/" : "/";
  type Row = { cells?: string[]; sourceUrl?: string };
  type CopyTable = { caption?: string; columns?: string[]; rows?: Row[]; lastCheckedAt?: string };
  const sections: { id: string; title?: string; body?: string; items?: { title?: string; body?: string }[]; table?: CopyTable }[] = content.sections ?? [];
  // The closing section renders last, after the questions, so the page ends back at the tool.
  const closingSection = sections.find((s) => s.id === "back-to-the-dig");
  const bodySections = [...sections.filter((s) => s.id !== "back-to-the-dig"), ...(closingSection ? [closingSection] : [])];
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
            <TodaysDig t={t} contactHref={contactHref} initial={initial ?? undefined} />
          </HeroTool>
        </div>

        {bodySections.map((s) => {
          const list = s.items?.length
            ? <Points key="l" items={s.items.map((it) => ({ title: it.title, text: it.body ?? "" }))} />
            : null;
          if (s.id === "back-to-the-dig") {
            return (
              <Closing key={s.id} id={s.id} title={s.title} line={s.body}
                action={<Link className="ss-primary dig-closing" href="#dig">{revealLabel}</Link>} />
            );
          }
          if (s.id === "todays-answers") {
            return (
              <Section key={s.id} id={s.id} title={s.title} lead={s.body} aside={<DigTiers />}>
                {list}
                {s.table ? copyTable(s.table) : null}
                <p><Link href="/answer/">Minellion answers by date: every recorded day, collapsed</Link></p>
              </Section>
            );
          }
          if (s.id === "back-to-the-dig") {
            return null; // rendered after the questions below, so it ends the page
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
        {closingSection ? (
          <Closing id={closingSection.id} title={closingSection.title} line={closingSection.body}
            action={<Link className="ss-primary dig-closing" href="#dig">{revealLabel}</Link>} />
        ) : null}
      </main>
      <SiteFooter route={route} content={content} config={config} />
    </>
  );
}
