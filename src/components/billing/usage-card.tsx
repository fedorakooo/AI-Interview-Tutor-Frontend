"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Entitlements } from "@/lib/api/workspaces";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import { formatDate } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/provider";
import { getInterviewLimit } from "@/lib/workspace/limits";
import { useWorkspace } from "@/lib/workspace/provider";

const PLAN_NAMES: Record<NonNullable<Entitlements["plan"]>, TranslationKey> = {
  trial: "plan.trial",
  pro: "plan.pro",
  team_pilot: "plan.teamPilot",
  team: "plan.team",
};

export function UsageCard({ entitlements }: { entitlements: Entitlements }) {
  const { t, locale } = useI18n();
  const { workspace } = useWorkspace();
  const { plan, status, period_end: periodEnd, interviews, usage, seats } = entitlements;
  const limit = getInterviewLimit(entitlements);
  const remaining = limit.kind === "available" ? limit.remaining : 0;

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
