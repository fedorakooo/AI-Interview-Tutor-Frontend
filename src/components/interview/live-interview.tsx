"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Square } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AnswerComposer } from "@/components/interview/answer-composer";
import { ConnectionBanner } from "@/components/interview/connection-banner";
import { Messages } from "@/components/interview/messages";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Interview } from "@/lib/api/interviews";
import { useI18n } from "@/lib/i18n/provider";
import { useInterviewConversation } from "@/lib/interview/use-interview-conversation";
import { useWorkspace } from "@/lib/workspace/provider";
import { invalidateInterviews } from "@/lib/workspace/queries";

export function LiveInterview({ interview }: { interview: Interview }) {
  const { t } = useI18n();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { workspace, paths } = useWorkspace();
  const { state, connection } = useInterviewConversation(workspace.id, interview.id);
  const [isEndOpen, setIsEndOpen] = useState(false);

  const { outcome } = state;
  const isFinished =
    outcome?.kind === "completed" || (outcome?.kind === "stopped" && outcome.reason === "finished");

  useEffect(() => {
    // The data of the interview changes on the server when it ends or stops.
    if (outcome) void invalidateInterviews(queryClient, workspace.id);
  }, [outcome, queryClient, workspace.id]);

  useEffect(() => {
    if (isFinished) router.replace(paths.report(interview.id));
  }, [interview.id, isFinished, paths, router]);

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

      {isFinished ? (
        <Link href={paths.report(interview.id)} className={buttonVariants()}>
          {t("interview.openReport")}
        </Link>
      ) : (
        <AnswerComposer state={state} connection={connection} language={interview.language} />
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
