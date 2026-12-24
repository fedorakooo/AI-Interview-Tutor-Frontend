"use client";

import Link from "next/link";
import { RequestPlan } from "@/components/billing/request-plan";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Entitlements } from "@/lib/api/workspaces";
import { canBuyPlan } from "@/lib/billing/plans";
import { useOffers } from "@/lib/billing/queries";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import { formatDate } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/provider";
import { getInterviewLimit, type InterviewLimitState } from "@/lib/workspace/limits";
import { useWorkspace } from "@/lib/workspace/provider";

type LimitKind = Exclude<InterviewLimitState["kind"], "available" | "unlimited">;

const TEXTS: Record<LimitKind, { title: TranslationKey; body: TranslationKey }> = {
  needs_verified_email: { title: "limit.verifyTitle", body: "limit.verifyBody" },
  trial_used: { title: "limit.trialTitle", body: "limit.trialBody" },
  period_used: { title: "limit.periodTitle", body: "limit.periodBody" },
  used: { title: "limit.periodTitle", body: "limit.usedBody" },
  no_plan: { title: "limit.noPlanTitle", body: "limit.noPlanBody" },
};

/** The end of the interviews. The history and the reports stay open. */
export function LimitReached({
  entitlements,
  isOnPlanPage = false,
}: {
  entitlements: Entitlements;
  isOnPlanPage?: boolean;
}) {
  const { t, locale } = useI18n();
  const { workspace, paths, permissions } = useWorkspace();
  const { data: offers, isPending } = useOffers();
  const limit = getInterviewLimit(entitlements);
  if (limit.kind === "available" || limit.kind === "unlimited") return null;

  const texts = TEXTS[limit.kind];
  const date = limit.kind === "period_used" ? formatDate(limit.renewsAt, locale) : "";
  const needsPlan = limit.kind === "trial_used" || limit.kind === "no_plan";
  const plans = canBuyPlan(entitlements) ? (offers?.plans.length ?? 0) : 0;
  const packs = entitlements.status === "active" ? (offers?.packs.length ?? 0) : 0;
  const canRequest = permissions.canRequestPro && needsPlan && !isPending && plans === 0;
  const canBuy = (needsPlan && plans > 0) || (!needsPlan && packs > 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t(texts.title)}</h2>
        </CardTitle>
        <CardDescription>{t(texts.body, { date })}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {entitlements.usage.interviews_reserved > 0 && (
          <p className="text-sm">{t("limit.reserved")}</p>
        )}
        {canRequest && (
          <>
            <p className="text-sm text-muted-foreground">{t("plan.proSummary")}</p>
            <RequestPlan plan="pro" label="plan.requestPro" />
          </>
        )}
        {workspace.kind === "organization" && !permissions.canRequestTeam && !canBuy && (
          <p className="text-sm text-muted-foreground">{t("plan.askOwner")}</p>
        )}
        <div className="flex flex-wrap gap-2">
          {(permissions.canRequestTeam || canBuy) && !isOnPlanPage && (
            <Link href={paths.plan} className={buttonVariants()}>
              {t(!canBuy ? "nav.plan" : needsPlan ? "plan.see" : "plan.seePacks")}
            </Link>
          )}
          <Link href={paths.interviews} className={buttonVariants({ variant: "outline" })}>
            {t("limit.openHistory")}
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
