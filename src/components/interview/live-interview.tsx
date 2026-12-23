"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Lightbulb, SkipForward, Square } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ConnectionBanner } from "@/components/interview/connection-banner";
import { Messages } from "@/components/interview/messages";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Interview } from "@/lib/api/interviews";
import { useI18n } from "@/lib/i18n/provider";
import { canAnswer, canRequestHint } from "@/lib/interview/conversation";
import { skipText } from "@/lib/interview/skip-text";
import { useInterviewConversation } from "@/lib/interview/use-interview-conversation";
import { useWorkspace } from "@/lib/workspace/provider";
import { invalidateInterviews } from "@/lib/workspace/queries";

const MAX_ANSWER_LENGTH = 8_000;

export function LiveInterview({ interview }: { interview: Interview }) {
  const { t } = useI18n();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { workspace, paths } = useWorkspace();
  const { state, connection } = useInterviewConversation(workspace.id, interview.id);
  const [answer, setAnswer] = useState("");
  const [isEndOpen, setIsEndOpen] = useState(false);

  const { outcome, undelivered } = state;
  const isFinished =
    outcome?.kind === "completed" || (outcome?.kind === "stopped" && outcome.reason === "finished");

  useEffect(() => {
    // The data of the interview changes on the server when it ends or stops.
    if (outcome) void invalidateInterviews(queryClient, workspace.id);
  }, [outcome, queryClient, workspace.id]);

  useEffect(() => {
    if (isFinished) router.replace(paths.report(interview.id));
  }, [interview.id, isFinished, paths, router]);

  const isReady = canAnswer(state);
  const text = answer.trim();

  const send = () => {
    if (!isReady || !text) return;
    connection.answer(text);
    setAnswer("");
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{interview.title}</h1>
          <p className="text-sm text-muted-foreground">
            {t(`level.${interview.level}`)} · {t(`language.${interview.language}`)}
            {state.settings &&
              ` · ${t("interview.plan", {
                questions: state.settings.questionCount,
                minutes: state.settings.durationMinutes,
              })}`}
          </p>
        </div>
        <Button
          variant="outline"
          disabled={state.isEnding || outcome !== null}
          onClick={() => setIsEndOpen(true)}
        >
          <Square className="size-4" />
          {t(state.isEnding ? "interview.ending" : "interview.end")}
        </Button>
      </header>

      <ConnectionBanner
        state={state}
        onRetry={() => connection.retry()}
        onResume={() => connection.resume()}
      />
      <Messages state={state} />

      {undelivered !== null && (
        <Alert>
          <AlertTitle>{t("interview.undeliveredTitle")}</AlertTitle>
          <AlertDescription className="space-y-3">
            <p className="whitespace-pre-wrap">{undelivered}</p>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setAnswer((current) => [undelivered, current].filter(Boolean).join("\n"));
                connection.restoreUndelivered();
              }}
            >
              {t("interview.undeliveredRestore")}
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {isFinished ? (
        <Link href={paths.report(interview.id)} className={buttonVariants()}>
          {t("interview.openReport")}
        </Link>
      ) : (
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
            aria-describedby="answer-hint"
            onChange={(event) => setAnswer(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
                event.preventDefault();
                send();
              }
            }}
          />
          <p id="answer-hint" className="text-sm text-muted-foreground">
            {t("interview.answerHint")}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={!isReady || !text}>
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
                connection.skip(skipText(state.settings?.language ?? interview.language))
              }
            >
              <SkipForward className="size-4" />
              {t("interview.skip")}
            </Button>
          </div>
        </form>
      )}

      <Dialog open={isEndOpen} onOpenChange={setIsEndOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("interview.endTitle")}</DialogTitle>
            <DialogDescription>{t("interview.endBody")}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEndOpen(false)}>
              {t("interview.keepGoing")}
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                setIsEndOpen(false);
                connection.end();
              }}
            >
              {t("interview.end")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
