"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import type { Interview } from "@/lib/api/interviews";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import { formatDateTime } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/provider";
import { isInterviewOpen, isReportPending } from "@/lib/interview/status";
import { useWorkspace } from "@/lib/workspace/provider";

function getResult(interview: Interview): { label: TranslationKey; score?: number } {
  const { report, status } = interview;
  if (isInterviewOpen(interview)) {
    return { label: status === "created" ? "history.created" : "history.inProgress" };
  }
  if (report && report.overall_score !== null) {
    return { label: "history.score", score: report.overall_score };
  }
  if (isReportPending(interview)) return { label: "history.waiting" };
  if (report?.is_partial) return { label: "history.partial" };
  if (report?.status === "not_assessed") return { label: "verdict.not_assessed" };
  if (report?.status === "failed") return { label: "history.reportFailed" };
  return { label: status === "failed" ? "history.failed" : "history.expired" };
}

export function InterviewRow({ interview }: { interview: Interview }) {
  const { t, locale } = useI18n();
  const { paths } = useWorkspace();
  const result = getResult(interview);
  const isOpen = isInterviewOpen(interview);

  return (
    <li>
      <Link
        href={isOpen ? paths.interview(interview.id) : paths.report(interview.id)}
        className="flex flex-wrap items-center gap-3 p-4 outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{interview.title}</span>
          <span className="block text-sm text-muted-foreground">
            {formatDateTime(interview.created_at, locale)} · {t(`level.${interview.level}`)} ·{" "}
            {t(`language.${interview.language}`)}
          </span>
        </span>
        <Badge variant={isOpen ? "default" : "secondary"}>
          {t(result.label, { score: result.score ?? 0 })}
        </Badge>
        {isOpen && (
          <span className="text-sm underline underline-offset-4">{t("history.continue")}</span>
        )}
      </Link>
    </li>
  );
}
