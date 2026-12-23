"use client";

import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/provider";
import { errorMessage } from "@/lib/utils/error-message";
import { useRequestPro } from "@/lib/workspace/queries";

export function RequestPro() {
  const { t, locale } = useI18n();
  const request = useRequestPro();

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
        {t("plan.requestPro")}
      </Button>
      {request.isError && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(request.error, t)}
        </p>
      )}
    </div>
  );
}
