import type { Entitlements } from "@/lib/api/workspaces";
import type { TranslationKey } from "@/lib/i18n/dictionaries";

export const PLAN_NAMES: Record<NonNullable<Entitlements["plan"]>, TranslationKey> = {
  trial: "plan.trial",
  pro: "plan.pro",
  team_pilot: "plan.teamPilot",
  team: "plan.team",
};

/** The provider still charges for the subscription, or tries to. */
export function isPaidOnline({ payment }: Entitlements): boolean {
  return payment?.status === "active" || payment?.status === "past_due";
}

/** A paid plan does not replace a full plan that the platform team gave, and nobody pays twice. */
export function canBuyPlan(entitlements: Entitlements): boolean {
  const { plan, status } = entitlements;
  const hasFullPlan = status === "active" && (plan === "pro" || plan === "team");
  return !hasFullPlan && !isPaidOnline(entitlements);
}
