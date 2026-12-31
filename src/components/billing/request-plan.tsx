"use client";

import { InlineError } from "@/components/common/inline-error";
import { Button } from "@/components/ui/button";
import type { RequestedPlan } from "@/lib/api/workspaces";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import { formatDate } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/provider";
import { useRequestPlan } from "@/lib/workspace/queries";

export function RequestPlan({ plan, label }: { plan: RequestedPlan; label: TranslationKey }) {
  const { t, locale } = useI18n();
  const request = useRequestPlan(plan);

  if (request.data) {
    return (
      <p role="status" className="text-sm">
        {t("plan.requestSent", { date: formatDate(request.data.created_at, locale) })}
      </p>
    );
  }
  return (
    <div className="space-y-2">
      <Button disabled={request.isPending} onClick={() => request.mutate()}>
        {t(label)}
      </Button>
      {request.isError && <InlineError error={request.error} />}
    </div>
  );
}
