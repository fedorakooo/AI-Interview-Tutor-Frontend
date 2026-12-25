"use client";

import Link from "next/link";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type { Entitlements } from "@/lib/api/workspaces";
import { useI18n } from "@/lib/i18n/provider";
import { useWorkspace } from "@/lib/workspace/provider";

export type SeatProblem = "no_plan" | "no_seats" | null;

/** Why nobody can be invited now. The Backend checks the same when it creates the invitation. */
export function getSeatProblem(entitlements: Entitlements): SeatProblem {
  const { plan, status, seats, is_unlimited: isUnlimited } = entitlements;
  if (isUnlimited) return null;
  if (!plan || status !== "active") return "no_plan";
  return seats.taken >= seats.total ? "no_seats" : null;
}

export function SeatsNotice({ entitlements }: { entitlements: Entitlements }) {
  const { t } = useI18n();
  const { paths, permissions } = useWorkspace();
  const problem = getSeatProblem(entitlements);
  if (!problem) return null;

  return (
    <Alert>
      <AlertTitle>{t(problem === "no_plan" ? "seats.noPlanTitle" : "seats.fullTitle")}</AlertTitle>
      <AlertDescription className="space-y-2">
        <p>
          {problem === "no_plan" ? t("seats.noPlanBody") : t("seats.fullBody", entitlements.seats)}
        </p>
        <p>
          {permissions.canRequestTeam ? (
            <Link href={paths.plan}>{t("seats.openPlan")}</Link>
          ) : (
            t("plan.askOwner")
          )}
        </p>
      </AlertDescription>
    </Alert>
  );
}
