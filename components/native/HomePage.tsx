import type { NativeRouteProps } from "@/components/native/registry";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { DigTiers, TodaysDig } from "@/components/native/TodaysDig";
import { HeroTool, Section, Closing, Faq, Points, inline } from "@/components/Layout";
import { uiStringsFor } from "@/lib/ui-strings";
import Link from "next/link";

/** The home: the day's record is the page, set in a shaft of sky and grass. */
export default function HomePage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const contactHref = config.routes.some((r) => r.path === "/contact") ? "/contact/" : "/";
  const sections: { id: string; title?: string; body?: string; items?: { title?: string; body?: string }[]; table?: { caption?: string } }[] = content.sections ?? [];
  const image = (content as { image?: { src?: string; alt?: string; credit?: string } }).image;
  const revealLabel = content.ctas?.find((c) => c.href === "/")?.label ?? content.ctas?.[0]?.label;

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
            ? <ul key="l">{s.items.map((it) => <li key={it.title ?? it.body}>{it.title ? <><strong>{inline(it.title)}</strong> {inline(it.body ?? "")}</> : inline(it.body ?? "")}</li>)}</ul>
            : null;
          if (s.id === "back-to-the-dig") {
            return (
              <Closing key={s.id} id={s.id} title={s.title} line={s.body}
                action={<Link className="ss-primary dig-closing" href="#todays-dig">{revealLabel}</Link>} />
            );
          }
          if (s.id === "todays-answers") {
            return (
              <Section key={s.id} id={s.id} title={s.title} lead={s.body} aside={<DigTiers />}>
                {list}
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
