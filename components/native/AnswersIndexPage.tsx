import type { NativeRouteProps } from "@/components/native/registry";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Section } from "@/components/Layout";;
import ArchiveDayLink from "@/components/native/ArchiveDayLink";
import { uiStringsFor } from "@/lib/ui-strings";
import { archiveDates } from "@/lib/minellion-archive";
import { dayWords } from "@/lib/minellion-record";
import Link from "next/link";

/** /answers/: every recorded day, newest first. Each day opens its own page. */
export default function AnswersIndexPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const dates = archiveDates().sort().reverse();
  const latest = dates[0];
  return (
    <>
      <SiteHeader route={route} content={content} config={config} />
      <main id="main" className="legal-main archive-main">
        <Section id="archive" level={1} title={content.h1} lead={content.heroText}>
          {dates.length > 0 ? (
            <ol className="archive-days" aria-label={t.digArchiveDays}>
              {dates.map((date) => (
                <li key={date}>
                  <ArchiveDayLink date={date} href={`/answers/${date}/`}>{dayWords(date)}</ArchiveDayLink>
                </li>
              ))}
            </ol>
          ) : (
            <p>{t.digStatusEmpty}</p>
          )}
          <p>
            <Link className="ss-primary" href={latest ? `/answers/${latest}/` : "/"}>{content.ctas?.[0]?.label ?? "Latest answers"}</Link>
          </p>
        </Section>
        {content.sections.map((s) => (
          <Section key={s.id} id={s.id} title={s.title} lead={s.body} band>
            {s.items?.length
              ? <ul className="archive-links">{s.items.map((it) => <li key={it.title}><strong>{it.title}</strong> — {it.body}</li>)}</ul>
              : null}
          </Section>
        ))}
      </main>
      <SiteFooter route={route} content={content} config={config} />
    </>
  );
}
