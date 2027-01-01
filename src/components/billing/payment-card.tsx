"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { PaymentError } from "@/components/billing/payment-error";
import { SeatsSection } from "@/components/billing/seats-section";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Payment } from "@/lib/api/payments";
import type { Entitlements } from "@/lib/api/workspaces";
import { isChangeVisible, type SubscriptionChange } from "@/lib/billing/changes";
import { isPaidOnline } from "@/lib/billing/plans";
import {
  useConfirmation,
  usePaymentPortal,
  useSetRenewal,
  type Confirmation,
} from "@/lib/billing/queries";
import type { Locale, Translate } from "@/lib/i18n/dictionaries";
import { formatDate } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/provider";
import { errorMessage } from "@/lib/utils/error-message";

function describePayment(payment: Payment, t: Translate, locale: Locale): string | null {
  if (payment.status === "past_due") return null;
  if (payment.status === "active" && payment.cancels_at) {
    return t("pay.cancelsAt", { date: formatDate(payment.cancels_at, locale) });
  }
  return t(`pay.status.${payment.status}`, { date: formatDate(payment.paid_until, locale) });
}

/** The subscription that is paid online. Every change shows only after the payment provider confirms it. */
export function PaymentCard({ entitlements }: { entitlements: Entitlements }) {
  const { t, locale } = useI18n();
  const portal = usePaymentPortal();
  const renewal = useSetRenewal();
  const [isCancelling, setIsCancelling] = useState(false);
  const [change, setChange] = useState<SubscriptionChange | null>(null);
  const { status: confirmation, waitAgain } = useConfirmation(
    change && ((current: Entitlements) => isChangeVisible(change, current)),
  );

  const { payment } = entitlements;
  if (!payment) return null;

  const expectChange = (next: SubscriptionChange) => {
    setChange(next);
    waitAgain();
  };
  const setRenewal = (renews: boolean) =>
    renewal.mutate(renews, {
      onSuccess: () => {
        setIsCancelling(false);
        expectChange({ kind: "renewal", renews });
      },
    });
  const isOverdue = payment.status === "past_due";
  const isLive = isPaidOnline(entitlements);
  const isBusy = renewal.isPending || confirmation === "waiting";
  const description = describePayment(payment, t, locale);

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t("pay.title")}</h2>
        </CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent className="space-y-4">
        {isOverdue && (
          <Alert variant="destructive">
            <AlertTitle>{t("pay.overdueTitle")}</AlertTitle>
            <AlertDescription>
              {entitlements.status === "active" && payment.grace_until
                ? t("pay.graceBody", { date: formatDate(payment.grace_until, locale) })
                : t("pay.overdueBody")}
            </AlertDescription>
          </Alert>
        )}
        <div className="flex flex-wrap gap-2">
          <Button
            variant={isOverdue ? "default" : "outline"}
            disabled={portal.isOpening}
            onClick={() => portal.mutate()}
          >
            {t(portal.isOpening ? "pay.opening" : isOverdue ? "pay.fix" : "pay.portal")}
          </Button>
          {isLive &&
            (payment.cancels_at ? (
              <Button disabled={isBusy} onClick={() => setRenewal(true)}>
                {t("pay.resume")}
              </Button>
            ) : (
              <Button variant="outline" disabled={isBusy} onClick={() => setIsCancelling(true)}>
                {t("pay.cancel")}
              </Button>
            ))}
        </div>
        <PaymentError error={portal.error} onRetry={() => portal.mutate()} />
        {!isCancelling && (
          <PaymentError error={renewal.error} onRetry={() => setRenewal(!!payment.cancels_at)} />
        )}

        {entitlements.plan === "team" && isLive && (
          <SeatsSection
            entitlements={entitlements}
            payment={payment}
            change={change}
            confirmation={confirmation}
            onChange={expectChange}
          />
        )}
        {/* The section above tells about the seats that wait for their payment. */}
        {!(change?.kind === "pending_seats" && confirmation === "confirmed") && (
          <ConfirmationNotice status={confirmation} onCheckAgain={waitAgain} />
        )}
      </CardContent>

      <ConfirmDialog
        open={isCancelling}
        title={t("pay.cancel")}
        description={t("pay.cancelBody", {
          date: formatDate((isOverdue && payment.grace_until) || payment.paid_until, locale),
        })}
        action={t("pay.cancel")}
        error={renewal.isError ? errorMessage(renewal.error, t) : null}
        isPending={renewal.isPending}
        onConfirm={() => setRenewal(false)}
        onClose={() => {
          setIsCancelling(false);
          renewal.reset();
        }}
      />
    </Card>
  );
}

function ConfirmationNotice({
  status,
  onCheckAgain,
}: {
  status: Confirmation;
  onCheckAgain: () => void;
}) {
  const { t } = useI18n();
  return (
    <div role="status" className="space-y-2 text-sm empty:-mt-4">
      {status === "waiting" && <p>{t("pay.waiting")}</p>}
      {status === "confirmed" && <p>{t("pay.confirmed")}</p>}
      {status === "late" && (
        <>
          <p>{t("pay.late")}</p>
          <Button variant="outline" size="sm" onClick={onCheckAgain}>
            {t("pay.checkAgain")}
          </Button>
        </>
      )}
    </div>
  );
}
