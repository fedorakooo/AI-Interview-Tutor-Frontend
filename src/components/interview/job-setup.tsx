"use client";

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { CvPicker } from "@/components/cv/cv-picker";
import { SetupError } from "@/components/interview/setup-error";
import { SetupOptions, type SetupOptionsValue } from "@/components/interview/setup-options";
import { useStartInterview } from "@/components/interview/use-start-interview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { interviewsApi, MAX_JOB_TEXT_LENGTH, type InterviewDraft } from "@/lib/api/interviews";
import { formatDateTime } from "@/lib/i18n/format";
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

function DraftReview({ draft, onBack }: { draft: InterviewDraft; onBack: () => void }) {
  const { t, locale } = useI18n();
  const start = useStartInterview();
  const [topicIds, setTopicIds] = useState(() => draft.topics.map(({ id }) => id));
  const [cvId, setCvId] = useState<string | null>(null);
  const needsCv = draft.cv_policy === "required" && !cvId;

  const toggle = (id: string, isKept: boolean) =>
    // The order of the draft makes equal choices equal requests.
    setTopicIds(
      draft.topics
        .map((topic) => topic.id)
        .filter((topicId) => (topicId === id ? isKept : topicIds.includes(topicId))),
    );

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>{draft.title}</h2>
          </CardTitle>
          <CardDescription>
            {t(`level.${draft.level}`)} · {t(`language.${draft.language}`)} ·{" "}
            {t("setup.minutes", { minutes: draft.duration_minutes })}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <fieldset className="space-y-3">
            <legend className="mb-1 font-medium">{t("setup.reviewTopics")}</legend>
            <p className="text-sm text-muted-foreground">{t("setup.reviewHint")}</p>
            {draft.topics.map((topic) => (
              <Label key={topic.id} className="flex items-center gap-3 font-normal">
                <Checkbox
                  checked={topicIds.includes(topic.id)}
                  onCheckedChange={(isKept) => toggle(topic.id, isKept)}
                />
                {topic.skill}
                {topic.required && <Badge variant="outline">{t("report.required")}</Badge>}
              </Label>
            ))}
            {topicIds.length === 0 && (
              <p role="alert" className="text-sm text-destructive">
                {t("setup.keepOne")}
              </p>
            )}
          </fieldset>
        </CardContent>
      </Card>

      {draft.cv_policy !== "none" && (
        <CvPicker policy={draft.cv_policy} value={cvId} onChange={setCvId} />
      )}

      <p className="text-sm text-muted-foreground">
        {t("setup.draftExpires", { date: formatDateTime(draft.expires_at, locale) })}
      </p>
      {start.isError && <SetupError error={start.error} />}
      <div className="flex flex-wrap gap-2">
        <Button
          size="lg"
          disabled={topicIds.length === 0 || needsCv || start.isPending || start.isSuccess}
          onClick={() =>
            start.mutate({
              kind: "draft",
              draftId: draft.id,
              body: { topic_ids: topicIds, cv_id: draft.cv_policy === "none" ? null : cvId },
            })
          }
        >
          {t(start.isPending ? "setup.starting" : "setup.start")}
        </Button>
        <Button size="lg" variant="outline" disabled={start.isPending} onClick={onBack}>
          {t("setup.changeText")}
        </Button>
      </div>
    </div>
  );
}
