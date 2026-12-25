"use client";

import { useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { Entitlements } from "@/lib/api/workspaces";
import {
  checkoutReturn,
  isNewPurchase,
  isPurchaseVisible,
  type PaymentResult,
} from "@/lib/billing/checkout-return";
import { useConfirmation, type Confirmation } from "@/lib/billing/queries";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import { useI18n } from "@/lib/i18n/provider";
import { useWorkspace } from "@/lib/workspace/provider";
import { useEntitlements } from "@/lib/workspace/queries";

/** After the payment page. The address proves nothing, so this only waits until the entitlements change. */
export function usePaymentReturn(result: PaymentResult | null) {
  const { workspace } = useWorkspace();
  const [purchase] = useState(() => {
    const saved = checkoutReturn.read();
    return saved?.workspaceId === workspace.id ? saved : null;
  });
  const { data } = useEntitlements();
  const [before, setBefore] = useState<Entitlements | null>(null);
  if (data && !before) setBefore(data);
  const isVisible = (now: Entitlements) =>
    purchase ? isPurchaseVisible(purchase, now) : !!before && isNewPurchase(before, now);
  return useConfirmation(result === "success" ? isVisible : null);
}

export function PaymentReturn({
  status,
  onCheckAgain,
}: {
  status: Confirmation;
  onCheckAgain: () => void;
}) {
  const { t } = useI18n();

  const texts: Record<typeof status, [TranslationKey, TranslationKey]> = {
    idle: ["pay.returnCancelledTitle", "pay.returnCancelledBody"],
    waiting: ["pay.returnWaitingTitle", "pay.returnWaitingBody"],
    confirmed: ["pay.returnConfirmedTitle", "pay.returnConfirmedBody"],
    late: ["pay.returnLateTitle", "pay.returnLateBody"],
  };
  const [title, body] = texts[status];

  return (
    <Alert role="status">
      <AlertTitle>{t(title)}</AlertTitle>
      <AlertDescription className="space-y-3">
        <p>{t(body)}</p>
        {status === "late" && (
          <Button variant="outline" size="sm" onClick={onCheckAgain}>
            {t("pay.checkAgain")}
          </Button>
        )}
      </AlertDescription>
    </Alert>
  );
}
