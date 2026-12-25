"use client";

import { useState } from "react";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/states";
import { CvPicker } from "@/components/cv/cv-picker";
import { SetupError } from "@/components/interview/setup-error";
import { SetupOptions, type SetupOptionsValue } from "@/components/interview/setup-options";
import { useStartInterview } from "@/components/interview/use-start-interview";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { CatalogueTemplate } from "@/lib/api/interviews";
import { useI18n } from "@/lib/i18n/provider";
import { useCatalogue } from "@/lib/workspace/queries";

const KINDS: CatalogueTemplate["kind"][] = ["speciality", "technology"];

export function CatalogueSetup({
  options,
  initialTemplateId,
  onOptionsChange,
}: {
  options: SetupOptionsValue;
  /** Chosen until the person takes another one. */
  initialTemplateId?: string;
  onOptionsChange: (options: SetupOptionsValue) => void;
}) {
  const { t } = useI18n();
  const catalogue = useCatalogue(options.language);
  const start = useStartInterview();
  // The key stays the same in both languages, while every language has versions of its own.
  const [chosenKey, setChosenKey] = useState<string | null>(null);
  const [cvId, setCvId] = useState<string | null>(null);

  const selected = catalogue.data?.find(({ id, key }) =>
    chosenKey ? key === chosenKey : id === initialTemplateId,
  );
  const isLevelMissing = !!selected && !selected.levels.includes(options.level);
  const needsCv = selected?.cv_policy === "required" && !cvId;

  const handleStart = () => {
    if (!selected) return;
    start.mutate({
      kind: "catalogue",
      body: {
        template_version_id: selected.version_id,
        level: options.level,
        language: options.language,
        cv_id: selected.cv_policy === "none" ? null : cvId,
      },
    });
  };

  return (
    <div className="space-y-8">
      <SetupOptions value={options} levels={selected?.levels} onChange={onOptionsChange} />

      {catalogue.isPending ? (
        <LoadingState />
      ) : !catalogue.data ? (
        <ErrorState error={catalogue.error} onRetry={() => void catalogue.refetch()} />
      ) : catalogue.data.length === 0 ? (
        <EmptyState title={t("setup.catalogueEmpty")} description={t("setup.catalogueEmptyBody")} />
      ) : (
        <RadioGroup
          aria-label={t("setup.choose")}
          className="space-y-6"
          value={selected?.key ?? null}
          onValueChange={(key) => setChosenKey(String(key))}
        >
          {KINDS.map((kind) => {
            const templates = catalogue.data.filter((template) => template.kind === kind);
            if (templates.length === 0) return null;
            return (
              <section key={kind} className="space-y-3">
                <h2 className="font-medium">{t(`setup.kind.${kind}`)}</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {templates.map((template) => (
                    <Label
                      key={template.id}
                      className="flex items-start gap-3 rounded-xl border p-4 font-normal has-data-checked:border-primary"
                    >
                      <RadioGroupItem value={template.key} className="mt-0.5" />
                      <span className="space-y-1">
                        <span className="block font-medium">{template.title}</span>
                        <span className="block text-sm text-muted-foreground">
                          {template.description}
                        </span>
                        <span className="block text-sm text-muted-foreground">
                          {t("setup.minutes", { minutes: template.duration_minutes })} ·{" "}
                          {template.topics.map(({ skill }) => skill).join(", ")}
                        </span>
                      </span>
                    </Label>
                  ))}
                </div>
              </section>
            );
          })}
        </RadioGroup>
      )}

      {selected && selected.cv_policy !== "none" && (
        <CvPicker policy={selected.cv_policy} value={cvId} onChange={setCvId} />
      )}

      {start.isError && <SetupError error={start.error} />}
      {isLevelMissing && (
        <p role="alert" className="text-sm text-destructive">
          {t("setup.levelMissing")}
        </p>
      )}
      <Button
        size="lg"
        disabled={!selected || isLevelMissing || needsCv || start.isPending || start.isSuccess}
        onClick={handleStart}
      >
        {t(start.isPending ? "setup.starting" : "setup.start")}
      </Button>
    </div>
  );
}
