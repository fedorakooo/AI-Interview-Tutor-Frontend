"use client";

import { useId, useState } from "react";
import { PaymentError } from "@/components/billing/payment-error";
import { SeatsField } from "@/components/billing/seats-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { PlanOffer } from "@/lib/api/payments";
import type { Entitlements } from "@/lib/api/workspaces";
import { parseSeats } from "@/lib/billing/changes";
import { PLAN_NAMES } from "@/lib/billing/plans";
import { formatPrice } from "@/lib/billing/price";
import { usePlanCheckout } from "@/lib/billing/queries";
import { useI18n } from "@/lib/i18n/provider";

/** The plans that this workspace can pay for online. The prices come only from the server. */
export function PlanOffers({
  offers,
  entitlements,
  isPaying,
}: {
  offers: PlanOffer[];
  entitlements: Entitlements;
  isPaying: boolean;
}) {
  const { t } = useI18n();
  if (offers.length === 0) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t("pay.offersTitle")}</h2>
        </CardTitle>
        <CardDescription>{t("pay.offersBody")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {offers.map((offer) => (
          <Offer
            key={offer.plan}
            offer={offer}
            taken={entitlements.seats.taken}
            isPaying={isPaying}
          />
        ))}
      </CardContent>
    </Card>
  );
}

function Offer({ offer, taken, isPaying }: { offer: PlanOffer; taken: number; isPaying: boolean }) {
  const { t, locale } = useI18n();
  const id = useId();
  const checkout = usePlanCheckout();
  const [value, setValue] = useState(String(Math.max(1, taken)));

  const { plan, price, is_per_seat: isPerSeat, interviews_per_month: count } = offer;
  const seats = isPerSeat ? parseSeats(value, taken) : null;
  // The answer names every plan, but only these two can be paid for.
  if (plan !== "pro" && plan !== "team") return null;
  const name = t(PLAN_NAMES[plan]);
  const pay = () => checkout.mutate(isPerSeat ? { plan, seats } : { plan });

  return (
    <section aria-labelledby={`${id}-name`} className="space-y-3">
      <h3 id={`${id}-name`} className="font-medium">
        {name}
      </h3>
      <p className="text-2xl font-semibold">
        {t(isPerSeat ? "pay.perSeat" : "pay.perMonth", { price: formatPrice(price, locale) })}
      </p>
      <p className="text-sm text-muted-foreground">
        {t(isPerSeat ? "pay.interviewsPerSeat" : "pay.interviews", { count })}. {t("pay.renews")}
      </p>
      {isPerSeat && (
        <>
          <SeatsField value={value} taken={taken} onChange={setValue} />
          {seats !== null && (
            <p className="text-sm font-medium">
              {t("pay.total", { price: formatPrice(price, locale, seats) })}
            </p>
          )}
        </>
      )}
      <PaymentError error={checkout.error} onRetry={pay} />
      <Button
        disabled={isPaying || checkout.isOpening || (isPerSeat && seats === null)}
        onClick={pay}
      >
        {checkout.isOpening ? t("pay.opening") : t("pay.buy", { plan: name })}
      </Button>
    </section>
  );
}
