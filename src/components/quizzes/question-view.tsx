"use client";

import { AnswerForm } from "@/components/quizzes/answer-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FLASHCARD_RATINGS, type QuizAttempt, type QuizQuestion } from "@/lib/api/quizzes";
import { formatDate } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/provider";
import { useRateFlashcard } from "@/lib/quizzes/queries";
import { latestAttempt, questionState } from "@/lib/quizzes/state";
import { cn } from "@/lib/utils";
import { errorMessage } from "@/lib/utils/error-message";

export function QuestionView({ question, title }: { question: QuizQuestion; title: string }) {
  const { t, locale } = useI18n();
  const latest = latestAttempt(question);
  const state = questionState(question);
  const isRepeated = question.type === "flashcard" && question.can_answer && !!latest;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="space-y-1">
          <p className="text-sm font-normal text-muted-foreground">
            {title} · {t(`quiz.type.${question.type}`)}
          </p>
          <h2 className="text-lg break-words whitespace-pre-wrap">{question.prompt}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {isRepeated && <p className="text-sm">{t("quiz.cardDue")}</p>}
        {question.can_answer ? (
          <>
            {latest?.status === "failed" && (
              <p role="alert" className="text-sm text-destructive">
                {t("quiz.checkFailed")}
              </p>
            )}
            {/* The form of a card that came back starts empty. */}
            <AnswerForm key={question.attempts.length} question={question} />
          </>
        ) : (
          <div aria-live="polite" className="space-y-4">
            {state === "checking" ? (
              <p className="text-sm text-muted-foreground">{t("quiz.checking")}</p>
            ) : (
              state !== "rating" && (
                <Badge variant={state === "wrong" ? "destructive" : "secondary"}>
                  {t(`quiz.state.${state}`)}
                </Badge>
              )
            )}
            {latest && <AnswerView question={question} attempt={latest} />}
            {state === "rating" && <RateCard question={question} />}
          </div>
        )}
        {!question.can_answer && question.review_at && (
          <p className="text-sm text-muted-foreground">
            {t("quiz.reviewAt", { date: formatDate(question.review_at, locale) })}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1 text-sm">
      <h3 className="font-medium">{title}</h3>
      {children}
    </div>
  );
}

function AnswerView({ question, attempt }: { question: QuizQuestion; attempt: QuizAttempt }) {
  const { t } = useI18n();
  const { solution, choices } = question;
  const text = "break-words whitespace-pre-wrap";

  return (
    <>
      {choices.length > 0 && (
        <ul className="space-y-2 text-sm">
          {choices.map((choice) => {
            const isRight = !!solution?.correct_choice_ids.includes(choice.id);
            const isChosen = attempt.choice_ids.includes(choice.id);
            return (
              <li
                key={choice.id}
                className={cn(
                  "flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2",
                  isRight && "border-primary",
                  isChosen && !isRight && solution && "border-destructive",
                )}
              >
                <span className="min-w-0 break-words">{choice.text}</span>
                <span className="flex gap-2">
                  {isChosen && <Badge variant="outline">{t("quiz.yourChoice")}</Badge>}
                  {isRight && <Badge>{t("quiz.rightChoice")}</Badge>}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {attempt.text && (
        <Block title={t("quiz.answer")}>
          <p className={text}>{attempt.text}</p>
        </Block>
      )}
      {question.type === "open_question" && attempt.score !== null && (
        <p className="font-medium">{t("quiz.points", { score: attempt.score })}</p>
      )}
      {attempt.status === "failed" && <p className="text-sm">{t("quiz.checkGivenUp")}</p>}
      {attempt.feedback && <p className={cn("text-sm", text)}>{attempt.feedback}</p>}
      {attempt.missed_points.length > 0 && (
        <Block title={t("quiz.missed")}>
          <ul className="list-disc pl-5">
            {attempt.missed_points.map((point, index) => (
              <li key={index}>{point}</li>
            ))}
          </ul>
        </Block>
      )}
      {solution?.reference_answer && (
        <Block title={t("quiz.right")}>
          <p className={text}>{solution.reference_answer}</p>
        </Block>
      )}
      {solution?.explanation && (
        <Block title={t("quiz.explanation")}>
          <p className={text}>{solution.explanation}</p>
        </Block>
      )}
    </>
  );
}

function RateCard({ question }: { question: QuizQuestion }) {
  const { t } = useI18n();
  const rate = useRateFlashcard(question);
  return (
    <fieldset className="space-y-2" disabled={rate.isPending}>
      <legend className="text-sm font-medium">{t("quiz.rate")}</legend>
      <div className="flex flex-wrap gap-2">
        {FLASHCARD_RATINGS.map((rating) => (
          <Button key={rating} variant="outline" onClick={() => rate.mutate(rating)}>
            {t(`quiz.rating.${rating}`)}
          </Button>
        ))}
      </div>
      {rate.isError && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(rate.error, t)}
        </p>
      )}
    </fieldset>
  );
}
