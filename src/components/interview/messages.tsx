"use client";

import { useEffect, useRef } from "react";
import { useI18n } from "@/lib/i18n/provider";
import {
  isAwaitingReply,
  type ConversationState,
  type Entry,
} from "@/lib/interview/conversation";
import { cn } from "@/lib/utils";

const STYLES: Record<Entry["kind"], string> = {
  interviewer: "mr-auto bg-muted",
  candidate: "ml-auto bg-primary text-primary-foreground",
  hint: "mr-auto border border-amber-500/40 bg-amber-500/10",
};

function Message({
  kind,
  text,
  status,
}: {
  kind: Entry["kind"];
  text: string;
  status?: string;
}) {
  const { t } = useI18n();
  return (
    <div className={cn("max-w-[85%] rounded-xl px-4 py-3 text-sm", STYLES[kind])}>
      <p className="mb-1 text-xs font-medium opacity-80">{t(`message.${kind}`)}</p>
      <p className="break-words whitespace-pre-wrap">{text}</p>
      {status && <p className="mt-1 text-xs opacity-80">{status}</p>}
    </div>
  );
}

export function Messages({ state }: { state: ConversationState }) {
  const { t } = useI18n();
  const end = useRef<HTMLDivElement>(null);
  const { entries, draft, turn } = state;

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [entries.length, draft?.text, turn?.turnId]);

  return (
    <div className="flex min-h-64 flex-col gap-3">
      <div
        role="log"
        aria-label={t("interview.conversation")}
        aria-live="polite"
        className="flex flex-col gap-3"
      >
        {entries.map((entry) => (
          <Message key={entry.key} kind={entry.kind} text={entry.text} />
        ))}
        {turn && turn.kind !== "hint" && (
          <Message
            kind="candidate"
            text={turn.text}
            status={t(state.connection === "online" ? "message.sent" : "message.waiting")}
          />
        )}
      </div>

      {/* A screen reader gets the whole message from the log and not every piece of it. */}
      {draft?.text && (
        <div aria-hidden data-testid="draft">
          <Message kind="interviewer" text={draft.text} />
        </div>
      )}
      <p role="status" className="text-sm text-muted-foreground empty:hidden">
        {turn?.kind === "hint"
          ? t("interview.hintWait")
          : isAwaitingReply(state) && !draft?.text
            ? t("interview.replyWait")
            : null}
      </p>
      <div ref={end} />
    </div>
  );
}
