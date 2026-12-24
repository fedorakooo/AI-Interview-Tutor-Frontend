"use client";

import { LimitReached } from "@/components/billing/limit-reached";
import { PacksCard } from "@/components/billing/packs-card";
import { PaymentCard } from "@/components/billing/payment-card";
import { PaymentReturn, usePaymentReturn } from "@/components/billing/payment-return";
import { PlanOffers } from "@/components/billing/plan-offers";
import { RequestPlan } from "@/components/billing/request-plan";
import { RequestTeam } from "@/components/billing/request-team";
import { UsageCard } from "@/components/billing/usage-card";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "@/components/common/states";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { PaymentResult } from "@/lib/billing/checkout-return";
import { canBuyPlan, isPaidOnline } from "@/lib/billing/plans";
import { useOffers } from "@/lib/billing/queries";
import { useI18n } from "@/lib/i18n/provider";
import { getInterviewLimit } from "@/lib/workspace/limits";
import { useWorkspace } from "@/lib/workspace/provider";
import { useEntitlements } from "@/lib/workspace/queries";

export function PlanScreen({ paymentResult = null }: { paymentResult?: PaymentResult | null }) {
  const { t } = useI18n();
  const { permissions } = useWorkspace();
  const { data, isPending, error, refetch } = useEntitlements();
  const offers = useOffers();
  const payment = usePaymentReturn(permissions.canViewBilling ? paymentResult : null);

  if (!permissions.canViewBilling) return <EmptyState title={t("plan.managersOnly")} />;

  if (data?.is_unlimited) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <PageHeader title={t("usage.title")} description={t("usage.description")} />
        <UsageCard entitlements={data} />
      </div>
    );
  }

  // A plan that the platform team gave is changed by that team, so there is nothing to ask for.
  const isOnTrial = data?.plan === "trial" && getInterviewLimit(data).kind !== "trial_used";
  // Nobody pays twice while the first payment is being checked.
  const isPaying = payment.status === "waiting";
  const plans = data && canBuyPlan(data) ? (offers.data?.plans ?? []) : [];
  const canRequestPro =
    permissions.canRequestPro && isOnTrial && !offers.isPending && plans.length === 0;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* An installation without plans must not flash their name. */}
      {!isPending && <PageHeader title={t("nav.plan")} description={t("plan.description")} />}
      {paymentResult && <PaymentReturn status={payment.status} onCheckAgain={payment.waitAgain} />}
      {isPending ? (
        <LoadingState />
      ) : data ? (
        <>
          <UsageCard entitlements={data} />
          <PaymentCard entitlements={data} />
          <LimitReached entitlements={data} isOnPlanPage />
          {offers.isError && (
            <div role="alert" className="flex flex-wrap items-center gap-3 text-sm">
              <p>{t("pay.offersFailed")}</p>
              <Button variant="outline" size="sm" onClick={() => void offers.refetch()}>
                {t("common.retry")}
              </Button>
            </div>
          )}
          <PlanOffers offers={plans} entitlements={data} isPaying={isPaying} />
          <PacksCard offers={offers.data?.packs ?? []} entitlements={data} isPaying={isPaying} />
          {/* The seats of a plan that is paid online are changed above. */}
          {permissions.canRequestTeam && !isPaidOnline(data) && <RequestTeam entitlements={data} />}
          {canRequestPro && (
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
