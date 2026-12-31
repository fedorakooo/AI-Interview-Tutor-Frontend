"use client";

import { useI18n } from "@/lib/i18n/provider";
import { errorMessage } from "@/lib/utils/error-message";

export function InlineError({ error }: { error: unknown }) {
  const { t } = useI18n();
  return (
    <p role="alert" className="text-sm text-destructive">
      {errorMessage(error, t)}
    </p>
  );
}
