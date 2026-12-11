// The site's one measurement helper: every event the plan names is reported here, at the moment it happens
// (never on page load), and goes through the measurement kit's track() to the site's own record
// (POST /api/_site/events) and the analytics platforms the page loads (production). page_view and the
// download's export are the kit's own reports (components/SiteEvents.tsx); a download here is marked
// data-shipsite-export for the same reason.
import { track } from "./shipsite-events";

type Props = Record<string, string | number | boolean>;

/** The visitor opened a day's prompt to see its recorded answers: the tool's job starts. */
export function reportTaskStart(promptIndex: number): void {
  track("task_start", { tool: "todays-dig", prompt: promptIndex });
}

/** The answers of a prompt are on screen: the tool's job is done. */
export function reportTaskComplete(promptIndex: number, answers: number): void {
  track("task_complete", { tool: "todays-dig", prompt: promptIndex, answers });
}

/** An earlier day's answers were opened from the archive. */
export function reportArchiveOpen(date: string): void {
  track("archive_open", { date });
}

/** The visitor set out to report a wrong answer from a day's row, or sent that report. */
export function reportAnswerReport(date: string, prompt: string, sent: boolean): void {
  track("answer_report", { date, prompt: String(prompt).slice(0, 60), ...(sent ? { sent: true } : {}) });
}

/** The visitor saved the day's answers: the kit reports export from data-shipsite-export and a[download] itself. */
export function reportExport(format: string): void {
  track("export", { format, tool: "todays-dig" });
}
