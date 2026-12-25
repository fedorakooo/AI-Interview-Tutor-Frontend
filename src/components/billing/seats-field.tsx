"use client";

import { useId } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MAX_SEATS, parseSeats } from "@/lib/billing/changes";
import { useI18n } from "@/lib/i18n/provider";

export function SeatsField({
  value,
  taken,
  onChange,
}: {
  value: string;
  /** A plan cannot have fewer seats than the organization already uses. */
  taken: number;
  onChange: (value: string) => void;
}) {
  const { t } = useI18n();
  const id = useId();
  const isInvalid = parseSeats(value, taken) === null;
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{t("pay.seats")}</Label>
      <Input
        id={id}
        type="number"
        inputMode="numeric"
        min={Math.max(1, taken)}
        max={MAX_SEATS}
        className="w-32"
        value={value}
        aria-invalid={isInvalid || undefined}
        aria-describedby={`${id}-hint`}
        onChange={(event) => onChange(event.target.value)}
      />
      <p
        id={`${id}-hint`}
        className={isInvalid ? "text-sm text-destructive" : "text-sm text-muted-foreground"}
      >
        {isInvalid
          ? t("pay.seatsInvalid", { min: Math.max(1, taken), max: MAX_SEATS })
          : t("pay.seatsHint", { taken })}
      </p>
    </div>
  );
}
