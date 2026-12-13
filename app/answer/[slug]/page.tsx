import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { isPreviewDeployment, siteConfig } from "@/lib/site-config";
import { loadPageContent } from "@/lib/content-loader";
import { AnswerDayPage, AnswerRecordPage } from "@/components/native/AnswerPage";
import { dayWords } from "@/lib/minellion-record";

/** The recorded days the build ships (public/records/<date>.json). */
async function recordedDates(): Promise<string[]> {
  try {
    const index = JSON.parse(await readFile(path.join(process.cwd(), "public", "records", "index.json"), "utf8"));
    return Array.isArray(index.dates) ? index.dates : [];
  } catch {
    return [];
  }
}

export const dynamic = "force-static";

export async function generateStaticParams() {
  return (await recordedDates()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const own = siteConfig.routes.find((r) => r.path === `/answer/${slug}/`);
  if (own) {
    const ownContent = await loadPageContent(own.contentKey, own);
    return {
      title: ownContent.title || own.title || ownContent.h1 || siteConfig.title,
      description: (ownContent.description || own.description || ownContent.heroText).slice(0, 300),
      robots: isPreviewDeployment() ? { index: false, follow: false } : { index: true, follow: true },
    };
  }
  const title = `Minellion Answers for ${dayWords(slug)}: All 7 Prompts`;
  const description = `Minellion answers for ${dayWords(slug)}: all 7 prompts of this day's daily, with rarity tier and points, collapsed so nothing is spoiled until you open it.`;
  return {
    title,
    description,
    robots: isPreviewDeployment() ? { index: false, follow: false } : { index: true, follow: true },
  };
}

export default async function AnswerRecordRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  // A day with its own content page (content/answer-<date>.json) is that page.
  const own = siteConfig.routes.find((r) => r.path === `/answer/${slug}/`);
  if (own) {
    const ownContent = await loadPageContent(own.contentKey, own);
    return <AnswerDayPage route={own} content={ownContent} config={siteConfig} />;
  }
  if (!(await recordedDates()).includes(slug)) return notFound();
  const route = siteConfig.routes.find((r) => r.path === "/answer/");
  if (!route) return notFound();
  const content = await loadPageContent(route.contentKey, route);
  return <AnswerRecordPage route={route} content={content} config={siteConfig} date={slug} />;
}
