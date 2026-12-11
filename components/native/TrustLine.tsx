import Link from "next/link";
import { recordedResults } from "@/lib/recorded-results";
import { dayWords } from "@/lib/minellion-record";

/** The plain refund and cancel terms beside the offer, and the count this site's own archive really holds. */
export function TrustLine() {
  const { days, answers, lastDate } = recordedResults();
  const count = lastDate
    ? `This week: ${answers} recorded answer${answers === 1 ? "" : "s"} over ${days} day${days === 1 ? "" : "s"}, up to ${dayWords(lastDate)}. Counted from this site's own archive.`
    : "This week: 0 recorded answers. Counted from this site's own archive.";
  return (
    <ul className="legal-list">
      <li><Link href="/refund/">Refund</Link>. Cancel: nothing to cancel, one-time payment, nothing renews.</li>
      <li>{count}</li>
    </ul>
  );
}
