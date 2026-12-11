import type { NativeRouteProps } from "@/components/native/registry";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Section } from "@/components/Layout";;
import { TodaysDig } from "@/components/native/TodaysDig";
import { uiStringsFor } from "@/lib/ui-strings";
import { archiveDates } from "@/lib/minellion-archive";
import { dayWords } from "@/lib/minellion-record";
import Link from "next/link";

/** /answers/<date>/: one recorded day, its 7 prompts collapsed until tapped. */
export default function AnswerDayPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const contactHref = config.routes.some((r) => r.path === "/contact/") ? "/contact/" : "/";
  const date = route.path.match(/^\/answers\/(\d{4}-\d{2}-\d{2})\/?$/)?.[1] ?? "";
  const dates = archiveDates().sort();
  const pos = dates.indexOf(date);
  const prev = pos > 0 ? dates[pos - 1] : null;
  const next = pos >= 0 && pos < dates.length - 1 ? dates[pos + 1] : null;
  return (
    <>
      <SiteHeader route={route} content={content} config={config} />
      <main id="main" className="legal-main archive-main">
        <Section id="answers" level={1} title={content.h1} lead={content.heroText}>
          <TodaysDig t={t} contactHref={contactHref} date={date} />
        </Section>
        {content.sections.map((s) => (
          <Section key={s.id} id={s.id} title={s.title} lead={s.body} band>
            {s.items?.length ? <ul className="archive-links">{s.items.map((it) => <li key={it.title}><strong>{it.title}</strong> — {it.body}</li>)}</ul> : null}
          </Section>
        ))}
        <Section id="other-days" title={t.digArchiveDays}>
          <ul className="archive-links">
            {prev ? <li><Link href={`/answers/${prev}/`}>{dayWords(prev)}</Link></li> : null}
            {next ? <li><Link href={`/answers/${next}/`}>{dayWords(next)}</Link></li> : null}
            <li><Link href="/answers/">{t.digArchiveIndex}</Link></li>
            <li><Link href="/">{t.digBackToday}</Link></li>
          </ul>
        </Section>
      </main>
      <SiteFooter route={route} content={content} config={config} />
    </>
  );
}
