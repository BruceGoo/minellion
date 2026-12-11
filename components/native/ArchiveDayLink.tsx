"use client";

import { track } from "@/lib/shipsite-events";

/** A link to one recorded day; the site's event record notes archive_open at the click. */
export default function ArchiveDayLink({ date, href, children }: { date: string; href: string; children: React.ReactNode }) {
  return (
    <a className="archive-day-link" href={href} onClick={() => track("archive_open", { date, path: href })}>
      {children}
    </a>
  );
}
