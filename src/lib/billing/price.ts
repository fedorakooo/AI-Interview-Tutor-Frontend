import type { Price } from "@/lib/api/payments";
import type { Locale } from "@/lib/i18n/dictionaries";

/** The amount comes in the smallest unit of the currency, and some currencies have no smaller unit. */
export function formatPrice({ amount, currency }: Price, locale: Locale, count = 1): string {
  const format = new Intl.NumberFormat(locale, { style: "currency", currency });
  const digits = format.resolvedOptions().maximumFractionDigits ?? 2;
  return format.format((amount * count) / 10 ** digits);
}
