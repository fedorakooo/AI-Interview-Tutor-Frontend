"use client";

import Link from "next/link";
import { RequestPro } from "@/components/billing/request-pro";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Entitlements } from "@/lib/api/workspaces";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import { formatDate } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/provider";
import { getInterviewLimit, type InterviewLimitState } from "@/lib/workspace/limits";
import { useWorkspace } from "@/lib/workspace/provider";

type LimitKind = Exclude<InterviewLimitState["kind"], "available">;

const TEXTS: Record<LimitKind, { title: TranslationKey; body: TranslationKey }> = {
  needs_verified_email: { title: "limit.verifyTitle", body: "limit.verifyBody" },
  trial_used: { title: "limit.trialTitle", body: "limit.trialBody" },
  period_used: { title: "limit.periodTitle", body: "limit.periodBody" },
  used: { title: "limit.periodTitle", body: "limit.usedBody" },
  no_plan: { title: "limit.noPlanTitle", body: "limit.noPlanBody" },
};

/** The end of the interviews. The history and the reports stay open. */
export function LimitReached({ entitlements }: { entitlements: Entitlements }) {
  const { t, locale } = useI18n();
  const { paths, permissions } = useWorkspace();
  const limit = getInterviewLimit(entitlements);
  if (limit.kind === "available") return null;

  const texts = TEXTS[limit.kind];
  const date = limit.kind === "period_used" ? formatDate(limit.renewsAt, locale) : "";
  const canRequest =
    permissions.canRequestPro && (limit.kind === "trial_used" || limit.kind === "no_plan");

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
            <RequestPro />
          </>
        )}
        <Link href={paths.interviews} className={buttonVariants({ variant: "outline" })}>
          {t("limit.openHistory")}
        </Link>
      </CardContent>
    </Card>
  );
}
