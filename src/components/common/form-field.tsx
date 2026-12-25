"use client";

import type { ComponentProps } from "react";
import type { FieldError } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isTranslationKey, type TranslationKey } from "@/lib/i18n/dictionaries";
import { useI18n } from "@/lib/i18n/provider";

type FormFieldProps = Omit<ComponentProps<typeof Input>, "id"> & {
  id: string;
  label: TranslationKey;
  error?: FieldError;
};

export function FormField({ id, label, error, ...inputProps }: FormFieldProps) {
  const { t } = useI18n();
  const text = error?.message;
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{t(label)}</Label>
      <Input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        {...inputProps}
      />
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {text && isTranslationKey(text) ? t(text) : t("validation.invalid")}
        </p>
      )}
    </div>
  );
}
