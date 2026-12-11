import type { NativeRouteProps } from "@/components/native/registry";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Section, Closing, inline } from "@/components/Layout";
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
        {content.sections.map((s) => (
          <Section key={s.id} id={s.id} title={s.title} lead={s.body}>
            {s.items?.length ? (
              <ul className="contact-list">
                {s.items.map((it) => (
                  <li key={it.title ?? it.body}>
                    {it.title ? <strong>{inline(it.title)}</strong> : null}
                    {it.title ? " " : null}
                    {inline(it.body ?? "")}
                  </li>
                ))}
              </ul>
            ) : null}
          </Section>
        ))}
        {back ? <Closing id="back-to-the-dig" title={t.fanDisclaimer} action={<Link className="ss-primary" href={back.href}>{back.label}</Link>} /> : null}
      </main>
      <SiteFooter route={route} content={content} config={config} />
    </>
  );
}
