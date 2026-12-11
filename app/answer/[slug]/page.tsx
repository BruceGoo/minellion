import type { Metadata } from "next";
import AnswerRecordRoute, { generateStaticParams } from "../../answers/[slug]/page";
import { isPreviewDeployment, absoluteSiteUrl } from "@/lib/site-config";
import { dayWords } from "@/lib/minellion-record";

export { generateStaticParams };

/** The plan's first spelling of a recorded day: /answer/<date>/, the same page as /answers/<date>/. */
export const dynamic = "force-static";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const day = dayWords(slug);
  return {
    title: `Minellion Answers for ${day}: all 7 prompts`,
    description: `Every Minellion Daily answer for ${day}, collapsed by default. Open a prompt to see the deepest answers and the blocks each dug.`,
    alternates: { canonical: absoluteSiteUrl(`/answer/${slug}/`) },
    robots: isPreviewDeployment() ? { index: false, follow: false } : { index: true, follow: true },
  };
}

export default AnswerRecordRoute;
