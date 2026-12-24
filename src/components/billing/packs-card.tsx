"use client";

import { PaymentError } from "@/components/billing/payment-error";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Pack, PackOffer } from "@/lib/api/payments";
import type { Entitlements } from "@/lib/api/workspaces";
import { formatPrice } from "@/lib/billing/price";
import { usePackCheckout } from "@/lib/billing/queries";
import { formatDate } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/provider";

/** Every pack has a balance of its own, apart from the interviews of the plan. */
export function PacksCard({
  offers,
  entitlements,
  isPaying,
}: {
  offers: PackOffer[];
  entitlements: Entitlements;
  isPaying: boolean;
}) {
  const { t } = useI18n();
  const { packs, status } = entitlements;
  const isPlanActive = status === "active";
  if (packs.length === 0 && offers.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t("pay.packsTitle")}</h2>
        </CardTitle>
        <CardDescription>{t("pay.packsBody")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {packs.length > 0 && (
          <ul className="space-y-3">
            {packs.map((pack, index) => (
              <PackBalance key={index} pack={pack} />
            ))}
          </ul>
        )}
        {packs.length > 0 && (
          <p className="text-sm text-muted-foreground">{t("pay.packsDisputed")}</p>
        )}
        {packs.length > 0 && !isPlanActive && <p className="text-sm">{t("pay.packsStopped")}</p>}
        {offers.length > 0 &&
          (isPlanActive ? (
            <ul className="grid gap-3 sm:grid-cols-2">
              {offers.map((offer) => (
                <PackToBuy key={offer.code} offer={offer} isPaying={isPaying} />
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">{t("pay.packNeedsPlan")}</p>
          ))}
      </CardContent>
    </Card>
  );
}

function PackBalance({ pack }: { pack: Pack }) {
  const { t, locale } = useI18n();
  return (
    <li className="space-y-1 border-l-2 pl-3 text-sm">
      <p className="font-medium">
        {t("pay.packLeft", { left: pack.left, total: pack.interviews })}
      </p>
      <p className="text-muted-foreground">
        {t("pay.packDates", {
          from: formatDate(pack.purchased_at, locale),
          to: formatDate(pack.expires_at, locale),
        })}
      </p>
      {pack.reserved > 0 && (
        <p className="text-muted-foreground">{t("pay.packReserved", { count: pack.reserved })}</p>
      )}
    </li>
  );
}

function PackToBuy({ offer, isPaying }: { offer: PackOffer; isPaying: boolean }) {
  const { t, locale } = useI18n();
  const checkout = usePackCheckout();
  const buy = () => checkout.mutate(offer.code);
  return (
    <li className="space-y-3 rounded-xl border p-4">
      <div>
        <h3 className="font-medium">{t("pay.packOffer", { count: offer.interviews })}</h3>
        <p className="text-xl font-semibold">{formatPrice(offer.price, locale)}</p>
        <p className="text-sm text-muted-foreground">
          {t("pay.packDays", { days: offer.valid_days })}
        </p>
      </div>
      <PaymentError error={checkout.error} onRetry={buy} />
      <Button variant="outline" disabled={isPaying || checkout.isOpening} onClick={buy}>
        {checkout.isOpening ? t("pay.opening") : t("pay.packBuy", { count: offer.interviews })}
      </Button>
    </li>
  );
}
