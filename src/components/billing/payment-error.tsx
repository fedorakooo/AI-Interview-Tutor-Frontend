"use client";

import { Button } from "@/components/ui/button";
import { AppError, NETWORK_ERROR } from "@/lib/api/client";
import { useI18n } from "@/lib/i18n/provider";
import { errorMessage } from "@/lib/utils/error-message";

const PASSING = ["PAYMENT_BUSY", "PAYMENT_PROVIDER_ERROR", NETWORK_ERROR];

/** A refusal of a payment operation. The one that can pass soon has a button to repeat the request. */
export function PaymentError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const { t } = useI18n();
  if (!error) return null;
  const canRetry = error instanceof AppError && PASSING.includes(error.errorCode ?? "");
  return (
    <div role="alert" className="space-y-2 text-sm text-destructive">
      <p>{errorMessage(error, t)}</p>
      {canRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          {t("common.retry")}
        </Button>
      )}
    </div>
  );
}
