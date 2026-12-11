import type { MetadataRoute } from "next";
import { readFileSync } from "node:fs";
import path from "node:path";
import { absoluteSiteUrl, localePublicPath, normalizeRoutePath, siteConfig } from "../lib/site-config";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const primary: MetadataRoute.Sitemap = siteConfig.routes.filter((route) => route.index !== false).map((route) => ({
    url: absoluteSiteUrl(route.path === "/" ? "/" : route.path),
    // The page's own last content change (written when its words are), never the build time.
    ...(route.lastModified ? { lastModified: route.lastModified } : {}),
    changeFrequency: route.path === "/" ? "weekly" : "monthly",
    priority: route.path === "/" ? 1 : 0.7,
  }));
  // Locale pages ship in the same sitemap under their public /{code}/ paths;
  // a site without locales contributes nothing here.
  const locales: MetadataRoute.Sitemap = (siteConfig.locales ?? []).flatMap((locale) =>
    locale.routes.filter((route) => route.index !== false).map((route) => ({
      url: absoluteSiteUrl(localePublicPath(locale.code, route.path)),
      ...(route.lastModified ? { lastModified: route.lastModified } : {}),
      changeFrequency: normalizeRoutePath(route.path) === "/" ? "weekly" as const : "monthly" as const,
      priority: normalizeRoutePath(route.path) === "/" ? 0.8 : 0.6,
    })));
  // One answer record page per recorded day (/answers/<date>/), each dated by its own day.
  let days: string[] = [];
  try {
    days = (JSON.parse(readFileSync(path.join(process.cwd(), "public", "records", "index.json"), "utf8")).dates as string[]) ?? [];
  } catch {}
  const records: MetadataRoute.Sitemap = days.map((date) => ({
    url: absoluteSiteUrl(`/answers/${date}/`),
    lastModified: date,
    changeFrequency: "monthly",
    priority: 0.5,
  }));
  // The same record under the archive's own spelling, /answer/<date>/, canonical to itself.
  const byDate: MetadataRoute.Sitemap = days.map((date) => ({
    url: absoluteSiteUrl(`/answer/${date}/`),
    lastModified: date,
    changeFrequency: "monthly",
    priority: 0.5,
  }));
  return [...primary, ...locales, ...records, ...byDate];
  return [...primary, ...locales, ...records];
}
