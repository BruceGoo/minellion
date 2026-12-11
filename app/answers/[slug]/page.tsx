import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { isPreviewDeployment, siteConfig, absoluteSiteUrl } from "@/lib/site-config";
import { loadPageContent } from "@/lib/content-loader";
import { AnswerRecordPage } from "@/components/native/AnswerPage";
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
  const day = dayWords(slug);
  const title = `Minellion Answers for ${day}: all 7 prompts`;
  const description = `Every Minellion Daily answer for ${day}, collapsed by default. Open a prompt to see the deepest answers and the blocks each dug.`;
  return {
    title,
    description,
    alternates: { canonical: absoluteSiteUrl(`/answers/${slug}/`) },
    robots: isPreviewDeployment() ? { index: false, follow: false } : { index: true, follow: true },
  };
}

export default async function AnswerRecordRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!(await recordedDates()).includes(slug)) return notFound();
  const route = siteConfig.routes.find((r) => r.path === "/answers/");
  if (!route) return notFound();
  const content = await loadPageContent(route.contentKey, route);
  return <AnswerRecordPage route={route} content={content} config={siteConfig} date={slug} />;
}
