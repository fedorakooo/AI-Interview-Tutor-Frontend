"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/states";
import { SetupOptions, type SetupOptionsValue } from "@/components/interview/setup-options";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  MAX_TOPIC_LENGTH,
  MIN_TOPIC_LENGTH,
  QUESTION_COUNTS,
  type WeakTopic,
} from "@/lib/api/quizzes";
import type { Entitlements } from "@/lib/api/workspaces";
import { useI18n } from "@/lib/i18n/provider";
import { useCreateQuiz, useQuizOptions } from "@/lib/quizzes/queries";
import { errorMessage } from "@/lib/utils/error-message";
import { useWorkspace } from "@/lib/workspace/provider";
import { useEntitlements } from "@/lib/workspace/queries";

export type InterviewTopic = Pick<WeakTopic, "session_id" | "topic_id">;

const OWN_TOPIC = "own";
const DEFAULT_COUNT = 5;

const getTopicKey = ({ session_id: sessionId, topic_id: topicId }: InterviewTopic) =>
  `${sessionId}:${topicId}`;

export function QuizForm({ initialTopic }: { initialTopic?: InterviewTopic }) {
  const { t } = useI18n();
  const options = useQuizOptions();
  // Only the managers of the workspace know the numbers. The others know whether a quiz is available.
  const { data: entitlements } = useEntitlements();

  return (
    <section aria-labelledby="new-quiz" className="space-y-6 rounded-xl border p-4 sm:p-6">
      <h2 id="new-quiz" className="text-xl font-semibold">
        {t("quiz.newTitle")}
      </h2>
      {options.isPending ? (
        <LoadingState />
      ) : !options.data ? (
        <ErrorState error={options.error} onRetry={() => void options.refetch()} />
      ) : options.data.is_available ? (
        <QuizFields
          weakTopics={options.data.weak_topics}
          initialTopic={initialTopic}
          allowance={entitlements?.is_unlimited ? null : (entitlements?.quizzes ?? null)}
        />
      ) : (
        <QuizUnavailable entitlements={entitlements} />
      )}
    </section>
  );
}

function QuizUnavailable({ entitlements }: { entitlements: Entitlements | undefined }) {
  const { t } = useI18n();
  const { paths } = useWorkspace();
  const quizzes = entitlements?.quizzes;
  if (entitlements?.interviews.needs_verified_email) {
    return <EmptyState title={t("limit.verifyTitle")} description={t("quiz.unavailableBody")} />;
  }
  const isUsedUp =
    entitlements?.status === "active" && !!quizzes && quizzes.used >= quizzes.limit;
  return (
    <EmptyState
      title={t(isUsedUp ? "quiz.limitTitle" : "quiz.unavailableTitle")}
      description={t(isUsedUp ? "quiz.limitBody" : "quiz.unavailableBody")}
      action={
        entitlements &&
        !entitlements.is_unlimited && (
          <Link href={paths.plan} className={buttonVariants({ variant: "outline" })}>
            {t("nav.plan")}
          </Link>
        )
      }
    />
  );
}

function QuizFields({
  weakTopics,
  initialTopic,
  allowance,
}: {
  weakTopics: WeakTopic[];
  initialTopic?: InterviewTopic;
  allowance: Entitlements["quizzes"];
}) {
  const { t, locale } = useI18n();
  const id = useId();
  const create = useCreateQuiz();

  const isListed =
    initialTopic && weakTopics.some((topic) => getTopicKey(topic) === getTopicKey(initialTopic));
  const topics = [
    // The link of a report can lead here with a topic that is not weak any more.
    ...(initialTopic && !isListed
      ? [{ ...initialTopic, title: t("quiz.interviewTopic"), level: null, is_recurring: false }]
      : []),
    ...weakTopics,
  ];
  const first = initialTopic ?? weakTopics[0];
  const [source, setSource] = useState(first ? getTopicKey(first) : OWN_TOPIC);
  const [ownTopic, setOwnTopic] = useState("");
  const [chosen, setChosen] = useState<SetupOptionsValue | null>(null);
  const [count, setCount] = useState(DEFAULT_COUNT);

  const selected = topics.find((topic) => getTopicKey(topic) === source);
  const options = chosen ?? { level: selected?.level ?? "middle", language: locale };
  const title = ownTopic.trim();
  const isReady =
    !!selected || (title.length >= MIN_TOPIC_LENGTH && title.length <= MAX_TOPIC_LENGTH);

  return (
    <form
      className="space-y-6"
      onSubmit={(event) => {
        event.preventDefault();
        create.mutate({
          topic: selected
            ? { session_id: selected.session_id, topic_id: selected.topic_id }
            : { title },
          ...options,
          question_count: count,
        });
      }}
    >
      {allowance && (
        <p className="text-sm text-muted-foreground">
          {t("quiz.left", {
            left: Math.max(0, allowance.limit - allowance.used),
            limit: allowance.limit,
          })}
        </p>
      )}
      <div className="space-y-2">
        <p id={`${id}-topic`} className="font-medium">
          {t("quiz.topic")}
        </p>
        <RadioGroup
          aria-labelledby={`${id}-topic`}
          className="grid gap-2 sm:grid-cols-2"
          value={source}
          onValueChange={(value) => setSource(String(value))}
        >
          {topics.map((topic) => (
            <Label
              key={getTopicKey(topic)}
              className="flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2 font-normal has-data-checked:border-primary"
            >
              <RadioGroupItem value={getTopicKey(topic)} />
              <span className="min-w-0 break-words">{topic.title}</span>
              {topic.is_recurring && <Badge variant="outline">{t("quiz.recurring")}</Badge>}
            </Label>
          ))}
          <Label className="flex items-center gap-2 rounded-lg border px-3 py-2 font-normal has-data-checked:border-primary">
            <RadioGroupItem value={OWN_TOPIC} />
            {t("quiz.ownTopic")}
          </Label>
        </RadioGroup>
      </div>
      {!selected && (
        <div className="space-y-2">
          <Label htmlFor={`${id}-title`}>{t("quiz.ownTopicLabel")}</Label>
          <Input
            id={`${id}-title`}
            value={ownTopic}
            maxLength={MAX_TOPIC_LENGTH}
            autoComplete="off"
            aria-describedby={`${id}-hint`}
            onChange={(event) => setOwnTopic(event.target.value)}
          />
          <p id={`${id}-hint`} className="text-sm text-muted-foreground">
            {t("quiz.ownTopicHint")}
          </p>
        </div>
      )}
      <SetupOptions value={options} languageLabel="quiz.language" onChange={setChosen} />
      <div className="space-y-2">
        <p id={`${id}-count`} className="font-medium">
          {t("quiz.count")}
        </p>
        <RadioGroup
          aria-labelledby={`${id}-count`}
          className="flex flex-wrap gap-2"
          value={String(count)}
          onValueChange={(value) => setCount(Number(value))}
        >
          {QUESTION_COUNTS.map((option) => (
            <Label
              key={option}
              className="flex items-center gap-2 rounded-lg border px-3 py-2 font-normal"
            >
              <RadioGroupItem value={String(option)} />
              {option}
            </Label>
          ))}
        </RadioGroup>
      </div>
      {create.isError && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(create.error, t, { PLAN_REQUIRED: "quiz.planRequired" })}
        </p>
      )}
      <Button size="lg" type="submit" disabled={!isReady || create.isPending || create.isSuccess}>
        {t(create.isPending ? "quiz.creating" : "quiz.create")}
      </Button>
    </form>
  );
}
