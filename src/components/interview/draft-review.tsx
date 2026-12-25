"use client";

import { useState } from "react";
import { CvPicker } from "@/components/cv/cv-picker";
import { SetupError } from "@/components/interview/setup-error";
import { useStartInterview } from "@/components/interview/use-start-interview";
import { TopicReasonList } from "@/components/knowledge/topic-reasons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import type { InterviewDraft } from "@/lib/api/interviews";
import type { ChosenTopicReason } from "@/lib/api/knowledge";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import { formatDateTime } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/provider";

/** The person looks at the topics of a draft before the interview starts. */
export function DraftReview({
  draft,
  reasons = [],
  backLabel = "setup.changeText",
  onBack,
}: {
  draft: InterviewDraft;
  /** Why the topics of an adaptive interview were chosen. */
  reasons?: ChosenTopicReason[];
  backLabel?: TranslationKey;
  onBack: () => void;
}) {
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

      {reasons.length > 0 && (
        <section aria-labelledby="draft-reasons" className="space-y-3">
          <h2 id="draft-reasons" className="font-medium">
            {t("adaptive.reasonsTitle")}
          </h2>
          <TopicReasonList reasons={reasons} />
        </section>
      )}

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
          {t(backLabel)}
        </Button>
      </div>
    </div>
  );
}
