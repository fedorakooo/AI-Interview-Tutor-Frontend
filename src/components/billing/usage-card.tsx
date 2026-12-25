"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Entitlements } from "@/lib/api/workspaces";
import { isPaidOnline, PLAN_NAMES } from "@/lib/billing/plans";
import { formatDate } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/provider";
import { getInterviewLimit, getPackInterviews, getPeriodInterviews } from "@/lib/workspace/limits";
import { useWorkspace } from "@/lib/workspace/provider";

export function UsageCard({ entitlements }: { entitlements: Entitlements }) {
  return entitlements.is_unlimited ? (
    <UnlimitedUsage entitlements={entitlements} />
  ) : (
    <PlanUsage entitlements={entitlements} />
  );
}

/** A self-hosted installation counts the usage, but has no plan, and its limits are only technical numbers. */
function UnlimitedUsage({ entitlements }: { entitlements: Entitlements }) {
  const { t, locale } = useI18n();
  const { workspace } = useWorkspace();
  const { interviews, usage, seats, quizzes } = entitlements;
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t("usage.title")}</h2>
        </CardTitle>
        <CardDescription>
          {t("usage.noLimit")}
          {interviews.renews_at &&
            ` ${t("usage.restarts", { date: formatDate(interviews.renews_at, locale) })}`}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-muted-foreground">{t("usage.interviews")}</dt>
          <dd>{usage.interviews_used}</dd>
          <dt className="text-muted-foreground">{t("plan.reserved")}</dt>
          <dd>{usage.interviews_reserved}</dd>
          {quizzes && (
            <>
              <dt className="text-muted-foreground">{t("plan.quizzes")}</dt>
              <dd>{quizzes.used}</dd>
            </>
          )}
          {workspace.kind === "organization" && (
            <>
              <dt className="text-muted-foreground">{t("plan.seatsHint")}</dt>
              <dd>{seats.taken}</dd>
            </>
          )}
        </dl>
      </CardContent>
    </Card>
  );
}

function PlanUsage({ entitlements }: { entitlements: Entitlements }) {
  const { t, locale } = useI18n();
  const { workspace } = useWorkspace();
  const { plan, status, interviews, usage, seats, quizzes } = entitlements;
  // The card of the online subscription says until when it is paid.
  const periodEnd = isPaidOnline(entitlements) ? null : entitlements.period_end;
  const limit = getInterviewLimit(entitlements);
  const remaining = limit.kind === "available" ? getPeriodInterviews(entitlements) : 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{plan ? t(PLAN_NAMES[plan]) : t("plan.none")}</h2>
        </CardTitle>
        <CardDescription>
          {t(status === "active" ? "plan.active" : "plan.inactive")}
          {periodEnd && ` · ${t("plan.until", { date: formatDate(periodEnd, locale) })}`}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        <p className="text-3xl font-semibold">
          {remaining}
          <span className="text-base font-normal text-muted-foreground">
            {" "}
            {t("plan.leftOf", { limit: interviews.limit })}
          </span>
        </p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-muted-foreground">{t("plan.used")}</dt>
          <dd>{usage.interviews_used}</dd>
          <dt className="text-muted-foreground">{t("plan.reserved")}</dt>
          <dd>{usage.interviews_reserved}</dd>
          {status === "active" && entitlements.packs.length > 0 && (
            <>
              <dt className="text-muted-foreground">{t("plan.fromPacks")}</dt>
              <dd>{getPackInterviews(entitlements)}</dd>
            </>
          )}
          {quizzes && (
            <>
              <dt className="text-muted-foreground">{t("plan.quizzes")}</dt>
              <dd>{t("plan.quizzesOf", quizzes)}</dd>
            </>
          )}
          {workspace.kind === "organization" && (
            <>
              <dt className="text-muted-foreground">{t("plan.seats")}</dt>
              <dd>
                {t("plan.seatsTaken", seats)}
                <span className="block text-muted-foreground">{t("plan.seatsHint")}</span>
              </dd>
            </>
          )}
          {interviews.renews_at && (
            <>
              <dt className="text-muted-foreground">{t("plan.renews")}</dt>
              <dd>{formatDate(interviews.renews_at, locale)}</dd>
            </>
          )}
        </dl>
      </CardContent>
    </Card>
  );
}
