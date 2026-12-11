import type { Metadata } from "next";
import AnswerRecordRoute, { generateStaticParams } from "../../answers/[slug]/page";
import { dayWords } from "@/lib/minellion-record";

export { generateStaticParams };

/** The plan's first spelling of a recorded day: /answer/<date>/, the same page as /answers/<date>/. */
export const dynamic = "force-static";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return {
    title: `Minellion Answers for ${dayWords(slug)}: All 7 Prompts`,
    description: `Minellion answers for ${dayWords(slug)}: all 7 prompts of this day's daily, with rarity tier and points, collapsed so nothing is spoiled until you open it.`,
    alternates: { canonical: `/answers/${slug}/` },
  };
}

export default AnswerRecordRoute;
