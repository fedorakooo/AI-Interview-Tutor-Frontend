"use client";

import Link from "next/link";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "@/components/common/states";
import { SelfTrainingLinks } from "@/components/interview/self-training-links";
import { QuizForm, type InterviewTopic } from "@/components/quizzes/quiz-form";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import type { QuizSummary } from "@/lib/api/quizzes";
import { formatDate } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/provider";
import { useQuizReviews, useQuizzes } from "@/lib/quizzes/queries";
import { useWorkspace } from "@/lib/workspace/provider";

export function QuizzesScreen({ initialTopic }: { initialTopic?: InterviewTopic }) {
  const { t } = useI18n();
  const { paths, permissions } = useWorkspace();
  const reviews = useQuizReviews();
  const dueCount = reviews.data?.items.length ?? 0;

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <PageHeader title={t("nav.quizzes")} description={t("quiz.description")} />
      <p className="text-sm text-muted-foreground">{t("quiz.separate")}</p>

      {dueCount > 0 && (
        <section
          aria-labelledby="due-cards"
          className="flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4"
        >
          <div>
            <h2 id="due-cards" className="font-medium">
              {t("quiz.dueTitle", { count: dueCount })}
            </h2>
            <p className="text-sm text-muted-foreground">{t("quiz.dueBody")}</p>
          </div>
          <Link href={paths.quizReviews} className={buttonVariants()}>
            {t("quiz.repeat")}
          </Link>
        </section>
      )}

      {permissions.canTrainAlone ? (
        <QuizForm initialTopic={initialTopic} />
      ) : (
        <EmptyState
          title={t("setup.disabledTitle")}
          description={t("setup.disabledBody")}
          action={<SelfTrainingLinks />}
        />
      )}
      <QuizList />
    </div>
  );
}

function QuizList() {
  const { t } = useI18n();
  const { data, isPending, error, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useQuizzes();
  const quizzes = data?.pages.flatMap(({ items }) => items);

  return (
    <section aria-labelledby="quiz-list" className="space-y-3">
      <h2 id="quiz-list" className="text-xl font-semibold">
        {t("quiz.listTitle")}
      </h2>
      {isPending ? (
        <LoadingState />
      ) : !quizzes ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : quizzes.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("quiz.empty")}</p>
      ) : (
        <ul className="divide-y overflow-hidden rounded-xl border">
          {quizzes.map((quiz) => (
            <QuizRow key={quiz.id} quiz={quiz} />
          ))}
        </ul>
      )}
      {hasNextPage && (
        <Button
          variant="outline"
          disabled={isFetchingNextPage}
          onClick={() => void fetchNextPage()}
        >
          {t("quiz.more")}
        </Button>
      )}
    </section>
  );
}

function QuizRow({ quiz }: { quiz: QuizSummary }) {
  const { t, locale } = useI18n();
  const { paths } = useWorkspace();
  const { status } = quiz;
  const { answered, correct, total, is_finished: isFinished } = quiz.result;
  return (
    <li>
      <Link
        href={paths.quiz(quiz.id)}
        className="flex flex-wrap items-center justify-between gap-2 p-4 hover:bg-muted/50"
      >
        <span className="min-w-0">
          <span className="block font-medium break-words">{quiz.topic.title}</span>
          <span className="block text-sm text-muted-foreground">
            {t(`level.${quiz.level}`)} · {t(`language.${quiz.language}`)} ·{" "}
            {formatDate(quiz.created_at, locale)}
          </span>
        </span>
        {status === "ready" ? (
          <span className="text-sm">
            {isFinished ? t("quiz.score", { correct, total }) : t("quiz.progress", { answered, total })}
          </span>
        ) : (
          <Badge variant={status === "failed" ? "destructive" : "secondary"}>
            {t(`quiz.status.${status}`)}
          </Badge>
        )}
      </Link>
    </li>
  );
}
