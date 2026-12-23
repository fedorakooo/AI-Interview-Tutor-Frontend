"use client";

import { ErrorState, LoadingState } from "@/components/common/states";
import { CvStatusBadge } from "@/components/cv/cv-status";
import { CvUpload } from "@/components/cv/cv-upload";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { CoreSchemas } from "@/lib/api/core";
import { useI18n } from "@/lib/i18n/provider";
import { useCvConsent, useCvs } from "@/lib/workspace/queries";

const NO_CV = "none";

export function CvPicker({
  policy,
  value,
  onChange,
}: {
  policy: Exclude<CoreSchemas["CvPolicy"], "none">;
  value: string | null;
  onChange: (cvId: string | null) => void;
}) {
  const { t } = useI18n();
  const cvs = useCvs();
  const consent = useCvConsent();
  // An interview sends the CV to the provider too, so without a current consent it cannot be chosen.
  const hasConsent = !!consent.data?.accepted_at;

  return (
    <fieldset className="space-y-3">
      <legend className="font-medium">{t("setup.cvTitle")}</legend>
      <p className="text-sm text-muted-foreground">
        {t(policy === "required" ? "setup.cvRequired" : "setup.cvOptional")}
      </p>
      {cvs.isPending ? (
        <LoadingState rows={1} />
      ) : cvs.isError ? (
        <ErrorState error={cvs.error} onRetry={() => void cvs.refetch()} />
      ) : (
        <RadioGroup
          aria-label={t("setup.cvTitle")}
          value={value ?? (policy === "optional" ? NO_CV : null)}
          onValueChange={(next) => onChange(next === NO_CV ? null : String(next))}
        >
          {policy === "optional" && (
            <Label className="flex items-center gap-3 rounded-lg border p-3 font-normal">
              <RadioGroupItem value={NO_CV} />
              {t("setup.noCv")}
            </Label>
          )}
          {hasConsent &&
            cvs.data.map((cv) => (
              <Label
                key={cv.id}
                className="flex items-center gap-3 rounded-lg border p-3 font-normal"
              >
                <RadioGroupItem value={cv.id} disabled={cv.status !== "completed"} />
                <span className="min-w-0 flex-1 truncate">
                  {cv.original_filename ?? t("cv.unnamed")}
                </span>
                {cv.status !== "completed" && <CvStatusBadge status={cv.status} />}
              </Label>
            ))}
        </RadioGroup>
      )}
      <CvUpload />
    </fieldset>
  );
}
