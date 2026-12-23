import type { Interview } from "@/lib/api/interviews";

/** The person can still talk to the interviewer. */
export function isInterviewOpen({ status, started_at: startedAt }: Interview): boolean {
  // The deadline is only for the start, so a started interview goes on after it.
  return (
    status === "created" ||
    status === "in_progress" ||
    (status === "expired" && startedAt !== null)
  );
}

/** The interview is over, and the server still works on the result. */
export function isReportPending({ status, report }: Interview): boolean {
  if (report) return report.status === "collecting" || report.status === "generating";
  return status === "completed" || status === "abandoned";
}
