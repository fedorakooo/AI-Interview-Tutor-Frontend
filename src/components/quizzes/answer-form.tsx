"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { MAX_QUIZ_ANSWER_LENGTH, type QuizAnswer, type QuizQuestion } from "@/lib/api/quizzes";
import { useI18n } from "@/lib/i18n/provider";
import { useAnswerQuestion } from "@/lib/quizzes/queries";
import { latestAttempt } from "@/lib/quizzes/state";
import { errorMessage } from "@/lib/utils/error-message";

const CHOICE = "flex items-center gap-3 rounded-lg border px-3 py-2 font-normal";

export function AnswerForm({ question }: { question: QuizQuestion }) {
  const { t } = useI18n();
  const id = useId();
  const answer = useAnswerQuestion(question);
  const [choiceIds, setChoiceIds] = useState<string[]>([]);
  const failed = latestAttempt(question)?.status === "failed" ? latestAttempt(question) : null;
  const [text, setText] = useState(failed?.text ?? "");

  const { type, choices } = question;
  const hasChoices = type === "single_choice" || type === "multiple_choice";
  const isCard = type === "flashcard";
  const words = text.trim();
  const isTooLong = words.length > MAX_QUIZ_ANSWER_LENGTH;
  const isReady = hasChoices ? choiceIds.length > 0 : (isCard || !!words) && !isTooLong;

  const toBody = (): QuizAnswer => {
    if (hasChoices) return { choice_ids: choiceIds };
    return words ? { text: words } : {};
  };

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        answer.mutate(toBody());
      }}
    >
      {type === "single_choice" && (
        <RadioGroup
          aria-label={t("quiz.type.single_choice")}
          className="space-y-2"
          value={choiceIds[0] ?? null}
          onValueChange={(value) => setChoiceIds([String(value)])}
        >
          {choices.map((choice) => (
            <Label key={choice.id} className={CHOICE}>
              <RadioGroupItem value={choice.id} />
              <span className="min-w-0 break-words">{choice.text}</span>
            </Label>
          ))}
        </RadioGroup>
      )}
      {type === "multiple_choice" && (
        <div role="group" aria-label={t("quiz.type.multiple_choice")} className="space-y-2">
          {choices.map((choice) => (
            <Label key={choice.id} className={CHOICE}>
              <Checkbox
                checked={choiceIds.includes(choice.id)}
                onCheckedChange={(isChosen) =>
                  setChoiceIds(
                    choices
                      .map((item) => item.id)
                      .filter((item) => (item === choice.id ? isChosen : choiceIds.includes(item))),
                  )
                }
              />
              <span className="min-w-0 break-words">{choice.text}</span>
            </Label>
          ))}
        </div>
      )}
      {!hasChoices && (
        <div className="space-y-2">
          <Label htmlFor={`${id}-text`}>
            {t("quiz.answer")}
            {isCard && (
              <span className="font-normal text-muted-foreground">({t("common.optional")})</span>
            )}
          </Label>
          <Textarea
            id={`${id}-text`}
            rows={isCard ? 2 : 6}
            className="max-h-96"
            value={text}
            aria-invalid={isTooLong || undefined}
            aria-describedby={isTooLong ? `${id}-problem` : undefined}
            onChange={(event) => setText(event.target.value)}
          />
          {isTooLong && (
            <p id={`${id}-problem`} role="alert" className="text-sm text-destructive">
              {t("quiz.answerTooLong", { limit: MAX_QUIZ_ANSWER_LENGTH })}
            </p>
          )}
        </div>
      )}
      {answer.isError && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(answer.error, t)}
        </p>
      )}
      <Button type="submit" disabled={!isReady || answer.isPending}>
        {t(answer.isPending ? "quiz.sending" : isCard ? "quiz.showBack" : "quiz.send")}
      </Button>
    </form>
  );
}
