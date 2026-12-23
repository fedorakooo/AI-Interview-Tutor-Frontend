"use client";

import { RequestPlan } from "@/components/billing/request-plan";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Entitlements } from "@/lib/api/workspaces";
import { useI18n } from "@/lib/i18n/provider";

/** The pilot is for an organization that never had a plan. More seats of Team are asked for in the same way. */
export function RequestTeam({ entitlements }: { entitlements: Entitlements }) {
  const { t } = useI18n();
  const isNew = entitlements.plan === null;
  const isOnTeam = entitlements.plan === "team" && entitlements.status === "active";

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t(isOnTeam ? "plan.moreSeatsTitle" : "plan.requestTitle")}</h2>
        </CardTitle>
        <CardDescription>{t(isOnTeam ? "plan.moreSeatsBody" : "plan.requestBody")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {isNew && (
          <div className="space-y-2">
            <p className="text-sm">{t("plan.pilotSummary")}</p>
            <RequestPlan plan="team_pilot" label="plan.requestPilot" />
          </div>
        )}
        <div className="space-y-2">
          {!isOnTeam && <p className="text-sm">{t("plan.teamSummary")}</p>}
          <RequestPlan plan="team" label={isOnTeam ? "plan.requestSeats" : "plan.requestTeam"} />
        </div>
      </CardContent>
    </Card>
  );
}
