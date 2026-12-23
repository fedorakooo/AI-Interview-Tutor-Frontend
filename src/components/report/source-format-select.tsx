"use client";

import { useId } from "react";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SOURCE_FORMATS, type SourceFormat } from "@/lib/api/interviews";
import { useI18n } from "@/lib/i18n/provider";
import { errorMessage } from "@/lib/utils/error-message";
import { useSaveSourcePreferences, useSourcePreferences } from "@/lib/workspace/queries";

const ANY = "any";

export function SourceFormatSelect() {
  const { t } = useI18n();
  const id = useId();
  const { data, isError } = useSourcePreferences();
  const save = useSaveSourcePreferences();
  const items = [
    { value: ANY, label: t("sources.anyFormat") },
    ...SOURCE_FORMATS.map((format) => ({ value: format, label: t(`sources.format.${format}`) })),
  ];

  // The sources are useful without the preference, so a failure only hides the choice.
  if (isError) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Label id={id}>{t("sources.preferred")}</Label>
      <Select
        items={items}
        value={data?.preferred_format ?? ANY}
        disabled={!data || save.isPending}
        onValueChange={(value) =>
          save.mutate({ preferred_format: value === ANY ? null : (value as SourceFormat) })
        }
      >
        <SelectTrigger aria-labelledby={id} className="min-w-44">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {save.isError && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(save.error, t)}
        </p>
      )}
    </div>
  );
}
