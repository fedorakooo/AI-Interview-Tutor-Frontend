"use client";

import Link from "next/link";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/common/states";
import { DeleteInterview } from "@/components/report/delete-interview";
import { ReportView } from "@/components/report/report-view";
import { ReportWaiting } from "@/components/report/report-waiting";
import { buttonVariants } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";
import { isInterviewOpen, isReportPending } from "@/lib/interview/status";
import { useWorkspace } from "@/lib/workspace/provider";
import { useInterview, useReport } from "@/lib/workspace/queries";

export function ReportScreen({ sessionId }: { sessionId: string }) {
  const { t } = useI18n();
  const { paths } = useWorkspace();
  const interview = useInterview(sessionId, { isWaiting: true });
  const report = useReport(sessionId, interview.data?.report?.status);

  if (interview.isPending) return <LoadingState />;
  if (!interview.data) {
    return (
      <ErrorState
        error={interview.error}
        onRetry={() => void interview.refetch()}
      />
    );
  }

  const { data } = interview;
  if (data.report && data.report.status !== "collecting") {
    if (report.data)
      return <ReportView interview={data} report={report.data} />;
    return report.isError ? (
      <ErrorState error={report.error} onRetry={() => void report.refetch()} />
    ) : (
      <LoadingState />
    );
  }
  if (isInterviewOpen(data) || isReportPending(data))
    return <ReportWaiting interview={data} />;

  return (
    <EmptyState
      title={t("report.noneTitle")}
      description={t(
        data.status === "failed"
          ? "interview.failedBody"
          : "interview.expiredBody",
      )}
      action={
        <div className="flex flex-wrap justify-center gap-3">
          <Link
            href={paths.interviews}
            className={buttonVariants({ variant: "outline" })}
          >
            {t("limit.openHistory")}
          </Link>
          <DeleteInterview sessionId={sessionId} />
        </div>
      }
    />
  );
}
