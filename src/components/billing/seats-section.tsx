"use client";

import { useState } from "react";
import { PaymentError } from "@/components/billing/payment-error";
import { SeatsField } from "@/components/billing/seats-field";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import type { Payment } from "@/lib/api/payments";
import type { Entitlements } from "@/lib/api/workspaces";
import { parseSeats, type SubscriptionChange } from "@/lib/billing/changes";
import { useCancelPendingSeats, useChangeSeats, type Confirmation } from "@/lib/billing/queries";
import { formatDateTime } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/provider";
import { errorMessage } from "@/lib/utils/error-message";

export function SeatsSection({
  entitlements,
  payment,
  change,
  confirmation,
  onChange,
}: {
  entitlements: Entitlements;
  payment: Payment;
  /** The last change of the subscription and whether it is confirmed. */
  change: SubscriptionChange | null;
  confirmation: Confirmation;
  onChange: (change: SubscriptionChange) => void;
}) {
  const { t, locale } = useI18n();
  const { total, taken } = entitlements.seats;
  const changeSeats = useChangeSeats();
  const cancelPending = useCancelPendingSeats();
  const [draft, setDraft] = useState<string | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);

  const value = draft ?? String(total);
  const seats = parseSeats(value, taken);
  const isWaiting = confirmation === "waiting";
  const isBusy = changeSeats.isPending || cancelPending.isPending || isWaiting;

  const send = (next: number) =>
    changeSeats.mutate(next, {
      onSuccess: ({ status }) => {
        setIsConfirming(false);
        setDraft(null);
        onChange({ kind: status === "pending" ? "pending_seats" : "seats", seats: next });
      },
    });

  // The answer knows about the waiting seats earlier than the entitlements do.
  const answer = changeSeats.data;
  const isAnswerCurrent =
    answer?.status === "pending" && change?.kind === "pending_seats" && confirmation !== "confirmed";
  const pendingSeats = payment.pending_seats ?? (isAnswerCurrent ? answer.pending_seats : null);
  const pendingUntil = payment.pending_until ?? (isAnswerCurrent ? answer.pending_until : null);

  if (pendingSeats) {
    // Only the answer to the change has the address, so after a reload the payment starts again.
    const payUrl = answer?.pending_seats === pendingSeats ? answer.pay_url : null;
    return (
      <section aria-labelledby="pending-seats" className="space-y-3">
        <Alert role="status">
          <AlertTitle id="pending-seats">{t("pay.seatsPendingTitle")}</AlertTitle>
          <AlertDescription>
            {pendingUntil
              ? t("pay.seatsPendingBody", {
                  seats: pendingSeats,
                  date: formatDateTime(pendingUntil, locale),
                })
              : t("pay.seatsPendingNoDate", { seats: pendingSeats })}
          </AlertDescription>
        </Alert>
        <div className="flex flex-wrap gap-2">
          {payUrl ? (
            <a
              href={payUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants()}
            >
              {t("pay.seatsPay")}
              <span className="sr-only"> ({t("pay.newTab")})</span>
            </a>
          ) : (
            <Button disabled={isBusy} onClick={() => send(pendingSeats)}>
              {t("pay.seatsPayAgain")}
            </Button>
          )}
          <Button
            variant="outline"
            disabled={changeSeats.isPending || cancelPending.isPending}
            onClick={() =>
              cancelPending.mutate(undefined, {
                onSuccess: () => {
                  changeSeats.reset();
                  onChange({ kind: "no_pending_seats" });
                },
              })
            }
          >
            {t("pay.seatsKeep")}
          </Button>
        </div>
        {!payUrl && (
          <p className="text-sm text-muted-foreground">{t("pay.seatsPayAgainHint")}</p>
        )}
        <PaymentError error={changeSeats.error} onRetry={() => send(pendingSeats)} />
        <PaymentError error={cancelPending.error} onRetry={() => cancelPending.mutate()} />
      </section>
    );
  }

  return (
    <section aria-labelledby="paid-seats" className="space-y-3 border-t pt-4">
      <h3 id="paid-seats" className="font-medium">
        {t("pay.seatsTitle")}
      </h3>
      <p className="text-sm">{t("pay.seatsNow", { total, taken })}</p>
      {/* The provider refuses a change until the last invoice is paid. */}
      {payment.status === "active" && (
        <>
          <p className="text-sm text-muted-foreground">{t("pay.seatsRules")}</p>
          <SeatsField value={value} taken={taken} onChange={setDraft} />
          <Button
            variant="outline"
            disabled={isBusy || seats === null || seats === total}
            onClick={() => setIsConfirming(true)}
          >
            {t("pay.seatsChange")}
          </Button>
          {seats !== null && (
            <ConfirmDialog
              open={isConfirming}
              title={t("pay.seatsConfirm", { from: total, to: seats })}
              description={t(seats > total ? "pay.seatsAddBody" : "pay.seatsRemoveBody")}
              action={t("pay.seatsChange")}
              actionVariant="default"
              error={changeSeats.isError ? errorMessage(changeSeats.error, t) : null}
              isPending={changeSeats.isPending}
              onConfirm={() => send(seats)}
              onClose={() => {
                setIsConfirming(false);
                changeSeats.reset();
              }}
            />
          )}
        </>
      )}
    </section>
  );
}
