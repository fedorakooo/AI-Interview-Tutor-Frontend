"use client";

import { LimitReached } from "@/components/billing/limit-reached";
import { RequestPlan } from "@/components/billing/request-plan";
import { RequestTeam } from "@/components/billing/request-team";
import { UsageCard } from "@/components/billing/usage-card";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "@/components/common/states";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useI18n } from "@/lib/i18n/provider";
import { getInterviewLimit } from "@/lib/workspace/limits";
import { useWorkspace } from "@/lib/workspace/provider";
import { useEntitlements } from "@/lib/workspace/queries";

export function PlanScreen() {
  const { t } = useI18n();
  const { permissions } = useWorkspace();
  const { data, isPending, error, refetch } = useEntitlements();

  if (!permissions.canViewBilling) return <EmptyState title={t("plan.managersOnly")} />;

  // A plan that runs is changed by the team of the platform, so there is nothing to ask for.
  const isOnTrial = data?.plan === "trial" && getInterviewLimit(data).kind !== "trial_used";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title={t("nav.plan")} description={t("plan.description")} />
      {isPending ? (
        <LoadingState />
      ) : data ? (
        <>
          <UsageCard entitlements={data} />
          <LimitReached entitlements={data} isOnPlanPage />
          {permissions.canRequestTeam && <RequestTeam entitlements={data} />}
          {permissions.canRequestPro && isOnTrial && (
            <Card>
              <CardHeader>
                <CardTitle>
                  <h2>{t("plan.pro")}</h2>
                </CardTitle>
                <CardDescription>{t("plan.proSummary")}</CardDescription>
              </CardHeader>
              <CardContent>
                <RequestPlan plan="pro" label="plan.requestPro" />
              </CardContent>
            </Card>
          )}
        </>
      ) : (
        <ErrorState error={error} onRetry={() => void refetch()} />
      )}
    </div>
  );
}
