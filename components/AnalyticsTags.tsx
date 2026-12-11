"use client";
// The owner's analytics platforms (owner-accounts.md, Analytics): read from lib/site-config.json, key analyticsTags,
// and loaded on the production site only, never on a preview. A platform without its key is simply not loaded.
import { useEffect } from "react";
import rawSiteConfig from "@/lib/site-config.json";

type Tags = { ga4?: string; clarity?: string; cloudflare?: string; gtm?: string; plausible?: { src?: string; domain?: string } };

function load(src: string, attrs: Record<string, string> = {}): void {
  const script = document.createElement("script");
  script.src = src;
  script.async = true;
  for (const [name, value] of Object.entries(attrs)) script.setAttribute(name, value);
  document.head.appendChild(script);
}

export function AnalyticsTags() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const w = window as unknown as Record<string, any>;
    const tags = (rawSiteConfig as { analyticsTags?: Tags }).analyticsTags ?? {};
    if (tags.ga4) {
      w.dataLayer ||= [];
      w.gtag = function gtag() { w.dataLayer.push(arguments); };
      w.gtag("js", new Date());
      w.gtag("config", tags.ga4);
      load(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tags.ga4)}`);
    }
    if (tags.plausible?.src) load(tags.plausible.src, tags.plausible.domain ? { "data-domain": tags.plausible.domain } : {});
    if (tags.clarity) {
      w.clarity = w.clarity || function clarity() { (w.clarity.q ||= []).push(arguments); };
      load(`https://www.clarity.ms/tag/${encodeURIComponent(tags.clarity)}`);
    }
    if (tags.gtm) {
      w.dataLayer ||= [];
      w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      load(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(tags.gtm)}`);
    }
    if (tags.cloudflare) load("https://static.cloudflareinsights.com/beacon.min.js", { "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }) });
  }, []);
  return null;
}
