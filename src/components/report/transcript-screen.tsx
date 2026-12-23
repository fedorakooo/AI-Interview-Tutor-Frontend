"use client";

import Link from "next/link";
import { useEffect } from "react";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "@/components/common/states";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";
import { useWorkspace } from "@/lib/workspace/provider";
import { useTranscript } from "@/lib/workspace/queries";

export function TranscriptScreen({ sessionId }: { sessionId: string }) {
  const { t } = useI18n();
  const { paths } = useWorkspace();
  const { data, isPending, error, refetch } = useTranscript(sessionId);

  useEffect(() => {
    // The browser looks for the anchor before the messages are loaded.
    if (data && window.location.hash) {
      document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
    }
  }, [data]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title={t("report.transcript")}
        action={
          <Link href={paths.report(sessionId)} className={buttonVariants({ variant: "outline" })}>
            {t("transcript.toReport")}
          </Link>
        }
      />
      {isPending ? (
        <LoadingState />
      ) : !data ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : data.messages.length === 0 ? (
        <EmptyState title={t("transcript.empty")} />
      ) : (
        <ol className="space-y-3">
          {data.messages.map((message) => (
            <li
              key={message.seq}
              id={`message-${message.seq}`}
              className={cn(
                "scroll-mt-20 rounded-xl border p-4 text-sm target:border-primary",
                message.role === "interviewer" && "bg-muted",
              )}
            >
              <p className="mb-1 flex items-center gap-2 text-xs font-medium text-muted-foreground">
                {t(`message.${message.role}`)}
                {message.is_skipped && <Badge variant="outline">{t("report.skipped")}</Badge>}
              </p>
              <p className="break-words whitespace-pre-wrap">{message.text}</p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
