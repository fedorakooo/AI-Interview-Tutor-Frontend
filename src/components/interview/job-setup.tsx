"use client";

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { DraftReview } from "@/components/interview/draft-review";
import { SetupError } from "@/components/interview/setup-error";
import { SetupOptions, type SetupOptionsValue } from "@/components/interview/setup-options";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { interviewsApi, MAX_JOB_TEXT_LENGTH } from "@/lib/api/interviews";
import { useI18n } from "@/lib/i18n/provider";
import { useWorkspace } from "@/lib/workspace/provider";

export function JobSetup({
  options,
  onOptionsChange,
}: {
  options: SetupOptionsValue;
  onOptionsChange: (options: SetupOptionsValue) => void;
}) {
  const { t } = useI18n();
  const { workspace } = useWorkspace();
  const [text, setText] = useState("");
  const create = useMutation({
    mutationFn: () => interviewsApi.createDraft(workspace.id, { text: text.trim(), ...options }),
  });

  if (create.data) {
    return <DraftReview key={create.data.id} draft={create.data} onBack={create.reset} />;
  }

  const isTooLong = text.trim().length > MAX_JOB_TEXT_LENGTH;
  return (
    <form
      className="space-y-6"
      onSubmit={(event) => {
        event.preventDefault();
        create.mutate();
      }}
    >
      <SetupOptions value={options} onChange={onOptionsChange} />
      <div className="space-y-2">
        <Label htmlFor="job-text">{t("setup.jobText")}</Label>
        <Textarea
          id="job-text"
          rows={12}
          className="max-h-96"
          value={text}
          disabled={create.isPending}
          aria-describedby="job-text-hint"
          aria-invalid={isTooLong || undefined}
          onChange={(event) => setText(event.target.value)}
        />
        <p id="job-text-hint" className="text-sm text-muted-foreground">
          {t("setup.jobTextHint")} {text.trim().length} / {MAX_JOB_TEXT_LENGTH}
        </p>
      </div>
      {create.isError && <SetupError error={create.error} />}
      {create.isPending && (
        <p role="status" className="text-sm text-muted-foreground">
          {t("setup.planWait")}
        </p>
      )}
      <Button type="submit" size="lg" disabled={!text.trim() || isTooLong || create.isPending}>
        {t(create.isPending ? "setup.planning" : "setup.makePlan")}
      </Button>
    </form>
  );
}
