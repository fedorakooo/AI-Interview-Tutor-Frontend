import { Lightbulb, SkipForward } from "lucide-react";
import { useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { InterviewLanguage } from "@/lib/api/interviews";
import { useI18n } from "@/lib/i18n/provider";
import type { InterviewConnection } from "@/lib/interview/connection";
import {
  canAnswer,
  canRequestHint,
  type ConversationState,
} from "@/lib/interview/conversation";
import { skipText } from "@/lib/interview/skip-text";

const MAX_ANSWER_LENGTH = 8_000;

type AnswerComposerProps = {
  state: ConversationState;
  connection: Pick<
    InterviewConnection,
    "answer" | "requestHint" | "skip" | "restoreUndelivered"
  >;
  language: InterviewLanguage;
};

export function AnswerComposer({
  state,
  connection,
  language,
}: AnswerComposerProps) {
  const { t } = useI18n();
  const [answer, setAnswer] = useState("");
  const { outcome, undelivered } = state;
  const isReady = canAnswer(state);
  const text = answer.trim();
  // Restoring a previous answer can exceed the native typing limit.
  const isTooLong = answer.length > MAX_ANSWER_LENGTH;
  const canSend = isReady && text.length > 0 && !isTooLong;

  const send = () => {
    if (!canSend) return;
    if (connection.answer(text)) setAnswer("");
  };

  return (
    <>
      {undelivered !== null && (
        <Alert>
          <AlertTitle>{t("interview.undeliveredTitle")}</AlertTitle>
          <AlertDescription className="space-y-3">
            <p className="whitespace-pre-wrap">{undelivered}</p>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setAnswer((current) =>
                  [undelivered, current].filter(Boolean).join("\n"),
                );
                connection.restoreUndelivered();
              }}
            >
              {t("interview.undeliveredRestore")}
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
      >
        <Label htmlFor="answer">{t("interview.answer")}</Label>
        <Textarea
          id="answer"
          rows={5}
          className="max-h-80"
          maxLength={MAX_ANSWER_LENGTH}
          value={answer}
          // The text stays editable while the connection is lost.
          disabled={outcome !== null}
          aria-invalid={isTooLong}
          aria-describedby="answer-hint"
          onChange={(event) => setAnswer(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              send();
            }
          }}
        />
        <p
          id="answer-hint"
          aria-live="polite"
          className={
            isTooLong
              ? "text-sm text-destructive"
              : "text-sm text-muted-foreground"
          }
        >
          {isTooLong
            ? t("interview.answerTooLong", { limit: MAX_ANSWER_LENGTH })
            : t("interview.answerHint")}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={!canSend}>
            {t("interview.send")}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!canRequestHint(state)}
            onClick={() => connection.requestHint()}
          >
            <Lightbulb className="size-4" />
            {t("interview.hint")}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!isReady}
            onClick={() =>
              connection.skip(skipText(state.settings?.language ?? language))
            }
          >
            <SkipForward className="size-4" />
            {t("interview.skip")}
          </Button>
        </div>
      </form>
    </>
  );
}
