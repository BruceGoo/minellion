import type { NativeRouteProps } from "@/components/native/registry";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Section, Points, Closing, inline } from "@/components/Layout";
import { ContactForm } from "@/components/site/ContactForm";
import { uiStringsFor } from "@/lib/ui-strings";
import Link from "next/link";

/** Contact: the form where the eye lands, then what to write and what belongs elsewhere. */
export default function ContactPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const back = content.ctas?.[0];
  const sections = content.sections ?? [];
  const backHref = back?.href ?? "/";
  const backLabel = back?.label ?? t.fanDisclaimer;
  const backLink = <Link className="ss-primary" href={backHref}>{backLabel}</Link>;
  return (
    <>
      <SiteHeader route={route} content={content} config={config} />
      <main id="main" className="contact-main">
        <Section id="write" level={1} title={content.h1} lead={content.heroText} band className="contact-form-section">
          <ContactForm t={t} />
        </Section>
        {sections.map((s) => (
          <Section key={s.id} id={s.id} title={s.title} lead={s.body}>
            <SectionItems items={s.items} />
          </Section>
        ))}
        <Closing id="back-to-the-dig" title={t.fanDisclaimer} action={backLink} />
      </main>
      <SiteFooter route={route} content={content} config={config} />
    </>
  );
}

function SectionItems({ items }: { items?: { title?: string; body?: string }[] }) {
  if (!items?.length) return null;
  return (
    <Points items={items.map((it) => ({ title: it.title, text: it.body ?? "" }))} />
  );
}
