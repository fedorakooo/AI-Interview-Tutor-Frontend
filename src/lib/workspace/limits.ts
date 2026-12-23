import type { Entitlements } from "@/lib/api/workspaces";

export type InterviewLimitState =
  | { kind: "available"; remaining: number }
  | { kind: "needs_verified_email" }
  | { kind: "trial_used" }
  | { kind: "period_used"; renewsAt: string }
  | { kind: "used" }
  | { kind: "no_plan" };

export function getInterviewLimit(entitlements: Entitlements): InterviewLimitState {
  const { interviews, usage, plan, status } = entitlements;
  if (interviews.needs_verified_email) return { kind: "needs_verified_email" };
  const remaining = interviews.limit - usage.interviews_used - usage.interviews_reserved;
  if (remaining > 0) return { kind: "available", remaining };
  if (plan === "trial") return { kind: "trial_used" };
  if (status !== "active") return { kind: "no_plan" };
  return interviews.renews_at
    ? { kind: "period_used", renewsAt: interviews.renews_at }
    : { kind: "used" };
}
