"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useI18n } from "@/lib/i18n/provider";
import { errorMessage } from "@/lib/utils/error-message";
import { useFeedback, useSendFeedback } from "@/lib/workspace/queries";

const MAX_COMMENT_LENGTH = 2_000;

/** A complaint about the score. The access to the transcript is a separate choice and is off by default. */
export function FeedbackForm({ sessionId }: { sessionId: string }) {
  const { t } = useI18n();
  const { data: saved } = useFeedback(sessionId);
  const send = useSendFeedback(sessionId);
  const [form, setForm] = useState<{ comment: string; hasAccess: boolean } | null>(null);

  if (!form) {
    return (
      <div className="space-y-2">
        {saved && (
          <p role="status" className="text-sm">
            {t(saved.transcript_access_granted ? "feedback.sentWithAccess" : "feedback.sent")}
          </p>
        )}
        <Button
          variant="outline"
          onClick={() => {
            send.reset();
            setForm({
              comment: saved?.comment ?? "",
              hasAccess: saved?.transcript_access_granted ?? false,
            });
          }}
        >
          {t(saved ? "feedback.change" : "feedback.open")}
        </Button>
      </div>
    );
  }

  const comment = form.comment.trim();
  return (
    <form
      className="space-y-4 rounded-xl border p-4"
      onSubmit={(event) => {
        event.preventDefault();
        send.mutate(
          { comment, transcript_access_granted: form.hasAccess },
          { onSuccess: () => setForm(null) },
        );
      }}
    >
      <h2 className="font-medium">{t("feedback.title")}</h2>
      <div className="space-y-2">
        <Label htmlFor="feedback-comment">{t("feedback.comment")}</Label>
        <Textarea
          id="feedback-comment"
          rows={4}
          maxLength={MAX_COMMENT_LENGTH}
          value={form.comment}
          onChange={(event) => setForm({ ...form, comment: event.target.value })}
        />
      </div>
      <Label className="flex items-start gap-3 font-normal">
        <Checkbox
          checked={form.hasAccess}
          onCheckedChange={(hasAccess) => setForm({ ...form, hasAccess })}
        />
        {t("feedback.access")}
      </Label>
      {send.isError && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(send.error, t)}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" disabled={!comment || send.isPending}>
          {t("feedback.send")}
        </Button>
        <Button type="button" variant="outline" onClick={() => setForm(null)}>
          {t("common.cancel")}
        </Button>
      </div>
    </form>
  );
}
