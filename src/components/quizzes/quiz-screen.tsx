"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "@/components/common/states";
import { QuestionView } from "@/components/quizzes/question-view";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Quiz } from "@/lib/api/quizzes";
import { useI18n } from "@/lib/i18n/provider";
import { useDeleteQuiz, useQuiz } from "@/lib/quizzes/queries";
import { findNextQuestion, getQuestionState, type QuestionState } from "@/lib/quizzes/state";
import { cn } from "@/lib/utils";
import { errorMessage } from "@/lib/utils/error-message";
import { useWorkspace } from "@/lib/workspace/provider";

export function QuizScreen({ quizId }: { quizId: string }) {
  const { t } = useI18n();
  const { workspace, paths } = useWorkspace();
  const { data: quiz, isPending, error, refetch } = useQuiz(quizId);

  if (isPending) return <LoadingState />;
  if (!quiz) return <ErrorState error={error} onRetry={() => void refetch()} />;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title={quiz.topic.title}
        description={`${t(`level.${quiz.level}`)} · ${t(`language.${quiz.language}`)}`}
        action={
          <Link href={paths.quizzes} className={buttonVariants({ variant: "outline" })}>
            {t("quiz.back")}
          </Link>
        }
      />
      {quiz.status === "generating" ? (
        <div role="status">
          <EmptyState title={t("quiz.waitTitle")} description={t("quiz.waitBody")} />
        </div>
      ) : quiz.status === "failed" ? (
        <EmptyState
          title={t("quiz.failedTitle")}
          description={t(`quiz.failed.${quiz.failure ?? "unavailable"}`)}
          action={
            <Link href={paths.quizzes} className={buttonVariants()}>
              {t("quiz.tryAgain")}
            </Link>
          }
        />
      ) : (
        <ReadyQuiz quiz={quiz} />
      )}
      {workspace.kind === "personal" && quiz.status !== "generating" && (
        <DeleteQuiz quizId={quizId} />
      )}
    </div>
  );
}

const STATE_CLASSES: Record<QuestionState, string> = {
  open: "",
  checking: "border-dashed",
  rating: "border-dashed",
  correct: "bg-primary/10",
  wrong: "bg-destructive/10 text-destructive",
  unchecked: "bg-muted",
};
const STATE_MARKS: Partial<Record<QuestionState, string>> = {
  checking: "…",
  rating: "?",
  correct: "✓",
  wrong: "✗",
};

function ReadyQuiz({ quiz }: { quiz: Quiz }) {
  const { t } = useI18n();
  const { questions, result } = quiz;
  const { answered, total } = result;
  const [index, setIndex] = useState(() => findNextQuestion(questions) ?? 0);
  const question = questions[index];
  const next = findNextQuestion(questions, index);

  return (
    <>
      <QuizResult quiz={quiz} />
      {!result.is_finished && (
        <p className="text-sm text-muted-foreground">{t("quiz.progress", { answered, total })}</p>
      )}
      <nav aria-label={t("quiz.questions")}>
        <ol className="flex flex-wrap gap-2">
          {questions.map((item, position) => {
            const state = getQuestionState(item);
            return (
              <li key={item.id}>
                <button
                  type="button"
                  aria-current={position === index ? "step" : undefined}
                  aria-label={`${t("quiz.question", { number: position + 1, total: questions.length })}: ${t(`quiz.state.${state}`)}`}
                  className={cn(
                    "h-9 min-w-9 rounded-lg border px-2 text-sm focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                    STATE_CLASSES[state],
                    position === index && "border-primary font-semibold",
                  )}
                  onClick={() => setIndex(position)}
                >
                  {position + 1}
                  <span aria-hidden>{STATE_MARKS[state] && ` ${STATE_MARKS[state]}`}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>
      {question && (
        <QuestionView
          key={question.id}
          question={question}
          title={t("quiz.question", { number: index + 1, total: questions.length })}
        />
      )}
      {question && next !== null && getQuestionState(question) !== "open" && (
        <div>
          <Button onClick={() => setIndex(next)}>{t("quiz.next")}</Button>
        </div>
      )}
    </>
  );
}

function QuizResult({ quiz }: { quiz: Quiz }) {
  const { t } = useI18n();
  const { paths, permissions } = useWorkspace();
  const { result, recheck } = quiz;
  if (!result.is_finished) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t("quiz.finishedTitle")}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p role="status" className="text-2xl font-semibold">
          {t("quiz.score", { correct: result.correct, total: result.total })}
        </p>
        <p className="text-sm text-muted-foreground">{t("quiz.separate")}</p>
        {recheck && permissions.canTrainAlone && (
          <>
            <p className="text-sm">{t("quiz.recheckBody", { title: recheck.title })}</p>
            <Link
              href={
                recheck.template_id
                  ? paths.recheck({
                      template: recheck.template_id,
                      level: quiz.level,
                      language: quiz.language,
                    })
                  : paths.newInterview
              }
              className={buttonVariants()}
            >
              {t("quiz.recheck")}
            </Link>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function DeleteQuiz({ quizId }: { quizId: string }) {
  const { t } = useI18n();
  const { paths } = useWorkspace();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const remove = useDeleteQuiz(quizId);

  return (
    <>
      <Button variant="outline" onClick={() => setIsOpen(true)}>
        {t("quiz.delete")}
      </Button>
      <ConfirmDialog
        open={isOpen}
        title={t("quiz.delete")}
        description={t("quiz.deleteBody")}
        action={t("quiz.delete")}
        error={remove.isError ? errorMessage(remove.error, t) : null}
        isPending={remove.isPending || remove.isSuccess}
        onConfirm={() => remove.mutate(undefined, { onSuccess: () => router.push(paths.quizzes) })}
        onClose={() => setIsOpen(false)}
      />
    </>
  );
}
