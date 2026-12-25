import type { Entitlements } from "@/lib/api/workspaces";

export type InterviewLimitState =
  | { kind: "unlimited" }
  | { kind: "available"; remaining: number }
  | { kind: "needs_verified_email" }
  | { kind: "trial_used" }
  | { kind: "period_used"; renewsAt: string }
  | { kind: "used" }
  | { kind: "no_plan" };

/** Whether the workspace can start an interview now. */
export function canStartInterview({ kind }: InterviewLimitState): boolean {
  return kind === "unlimited" || kind === "available";
}

/** The interviews of the current period, without the packs. */
export function getPeriodInterviews({ interviews, usage }: Entitlements): number {
  return Math.max(0, interviews.limit - usage.interviews_used - usage.interviews_reserved);
}

/** The interviews of the packs work only while a plan is in force. */
export function getPackInterviews({ packs, status }: Entitlements): number {
  return status === "active" ? packs.reduce((total, { left }) => total + left, 0) : 0;
}

export function getInterviewLimit(entitlements: Entitlements): InterviewLimitState {
  const { interviews, plan, status } = entitlements;
  // The numbers of such an installation mean nothing.
  if (entitlements.is_unlimited) return { kind: "unlimited" };
  if (interviews.needs_verified_email) return { kind: "needs_verified_email" };
  const remaining = getPeriodInterviews(entitlements) + getPackInterviews(entitlements);
  if (remaining > 0) return { kind: "available", remaining };
  if (plan === "trial") return { kind: "trial_used" };
  if (status !== "active") return { kind: "no_plan" };
  return interviews.renews_at
    ? { kind: "period_used", renewsAt: interviews.renews_at }
    : { kind: "used" };
}
