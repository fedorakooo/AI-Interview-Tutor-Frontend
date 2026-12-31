"use client";

import Link from "next/link";
import { useState } from "react";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "@/components/common/states";
import { QuestionView } from "@/components/quizzes/question-view";
import { Button, buttonVariants } from "@/components/ui/button";
import type { DueFlashcard } from "@/lib/api/quizzes";
import { useI18n } from "@/lib/i18n/provider";
import { useQuiz, useQuizReviews } from "@/lib/quizzes/queries";
import { getQuestionState } from "@/lib/quizzes/state";
import { useWorkspace } from "@/lib/workspace/provider";

export function QuizReviewScreen() {
  const { t } = useI18n();
  const { paths } = useWorkspace();
  const { data, isPending, error, refetch } = useQuizReviews();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title={t("quiz.reviewTitle")}
        description={t("quiz.reviewDescription")}
        action={
          <Link href={paths.quizzes} className={buttonVariants({ variant: "outline" })}>
            {t("quiz.back")}
          </Link>
        }
      />
      {isPending ? (
        <LoadingState />
      ) : !data ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : (
        <CardDeck due={data.items} />
      )}
    </div>
  );
}

/** A repeated card leaves the list of the server at once, so the cards of this visit stay fixed. */
function CardDeck({ due }: { due: DueFlashcard[] }) {
  const { t } = useI18n();
  const [cards] = useState(due);
  const [index, setIndex] = useState(0);
  const card = cards[index];

  if (cards.length === 0) {
    return <EmptyState title={t("quiz.reviewEmpty")} description={t("quiz.reviewEmptyBody")} />;
  }
  if (!card) return <EmptyState title={t("quiz.reviewDone")} />;
  return (
    <ReviewCard
      key={card.question_id}
      card={card}
      title={t("quiz.reviewProgress", { number: index + 1, total: cards.length })}
      onNext={() => setIndex(index + 1)}
    />
  );
}

function ReviewCard({
  card,
  title,
  onNext,
}: {
  card: DueFlashcard;
  title: string;
  onNext: () => void;
}) {
  const { t } = useI18n();
  const { data: quiz, isPending, error, refetch } = useQuiz(card.quiz_id);
  const question = quiz?.questions.find(({ id }) => id === card.question_id);
  const isDone = !!question && !question.can_answer && getQuestionState(question) !== "rating";

  return (
    <div className="space-y-4">
      {isPending ? (
        <LoadingState rows={1} />
      ) : question ? (
        <QuestionView question={question} title={title} />
      ) : (
        <ErrorState error={error} onRetry={() => void refetch()} />
      )}
      <Button variant={isDone ? "default" : "outline"} onClick={onNext}>
        {t(isDone ? "quiz.reviewNext" : "quiz.reviewSkip")}
      </Button>
    </div>
  );
}
