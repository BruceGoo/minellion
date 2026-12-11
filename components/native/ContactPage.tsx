import type { NativeRouteProps } from "@/components/native/registry";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Section, Cards, Closing, inline } from "@/components/Layout";
import { ContactForm } from "@/components/site/ContactForm";
import { uiStringsFor } from "@/lib/ui-strings";
import Link from "next/link";

/** Contact: the form where the eye lands, then what to write and what belongs elsewhere. */
export default function ContactPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const back = content.ctas?.[0];
  return (
    <>
      <SiteHeader route={route} content={content} config={config} />
      <main id="main" className="contact-main">
        <Section id="write" title={content.h1} lead={content.heroText} band className="contact-form-section">
          <ContactForm t={t} />
        </Section>
        {content.sections.map((s) => (
          <Section key={s.id} id={s.id} title={s.title} lead={s.body}>
            {s.items?.length ? (
              <Cards>
                {s.items.map((it) => (
                  <article key={it.title} className="contact-card">
                    <h3>{it.title}</h3>
                    <p>{inline(it.body ?? "")}</p>
                  </article>
                ))}
              </Cards>
            ) : null}
          </Section>
        ))}
        {back ? <Closing id="back-to-the-dig" title={t.fanDisclaimer} action={<Link className="ss-primary" href={back.href}>{back.label}</Link>} /> : null}
      </main>
      <SiteFooter route={route} content={content} config={config} />
    </>
  );
}
