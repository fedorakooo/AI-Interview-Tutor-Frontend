"use client";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import { useI18n } from "@/lib/i18n/provider";
import type { ConversationState, StopReason } from "@/lib/interview/conversation";

const RESUMABLE: Partial<Record<StopReason, TranslationKey>> = {
  replaced: "interview.continueHere",
  unreachable: "common.retry",
};

/** The state of the connection in words, together with the one thing that the person can do about it. */
export function ConnectionBanner({
  state,
  onRetry,
  onResume,
}: {
  state: ConversationState;
  onRetry: () => void;
  onResume: () => void;
}) {
  const { t } = useI18n();
  const { outcome, connection, hasBeenOnline, attempts, isReplyFailed, notice } = state;

  if (outcome?.kind === "completed" || (outcome?.kind === "stopped" && outcome.reason === "finished")) {
    return (
      <Alert role="status">
        <AlertTitle>{t("interview.completed")}</AlertTitle>
      </Alert>
    );
  }
  if (outcome?.kind === "stopped") {
    const action = RESUMABLE[outcome.reason];
    return (
      <Alert variant="destructive">
        <AlertTitle>{t(`stopped.${outcome.reason}`)}</AlertTitle>
        {action && (
          <AlertDescription>
            <Button size="sm" variant="outline" onClick={onResume}>
              {t(action)}
            </Button>
          </AlertDescription>
        )}
      </Alert>
    );
  }
  if (isReplyFailed || notice === "invalid_frame") {
    return (
      <Alert variant="destructive">
        <AlertTitle>{t(isReplyFailed ? "interview.replyFailed" : "notice.invalid_frame")}</AlertTitle>
        <AlertDescription>
          <Button size="sm" variant="outline" onClick={onRetry}>
            {t("common.retry")}
          </Button>
        </AlertDescription>
      </Alert>
    );
  }
  if (connection !== "online") {
    const isRestoring = hasBeenOnline || attempts > 0;
    return (
      <Alert role="status">
        <AlertTitle>{t(isRestoring ? "interview.lost" : "interview.connecting")}</AlertTitle>
        {isRestoring && <AlertDescription>{t("interview.lostBody")}</AlertDescription>}
      </Alert>
    );
  }
  if (notice) {
    return (
      <Alert role="status">
        <AlertTitle>{t(`notice.${notice}`)}</AlertTitle>
      </Alert>
    );
  }
  return null;
}
