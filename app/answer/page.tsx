import { notFound } from "next/navigation";
import { siteConfig, isPreviewDeployment } from "@/lib/site-config";
import { loadPageContent } from "@/lib/content-loader";
import { PageRenderer } from "@/components/PageRenderer";

/** /answer/: the plan's answers directory, listing every recorded day (its own route in site-config). */
export const dynamic = "force-static";

export default async function AnswerDirectoryRoute() {
  const route = siteConfig.routes.find((r) => r.path === "/answer/");
  if (!route) return notFound();
  const content = await loadPageContent(route.contentKey, route);
  return <PageRenderer route={route} content={content} config={siteConfig} />;
}

export async function generateMetadata() {
  const route = siteConfig.routes.find((r) => r.path === "/answer/");
  if (!route) return {};
  const content = await loadPageContent(route.contentKey, route);
  return {
    title: content.title || route.title || content.h1,
    description: (content.description || route.description || "").slice(0, 300),
    robots: isPreviewDeployment() ? { index: false, follow: false } : { index: true, follow: true },
  };
}
