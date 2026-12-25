"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/states";
import { LiveInterview } from "@/components/interview/live-interview";
import { buttonVariants } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";
import { isInterviewOpen } from "@/lib/interview/status";
import { useWorkspace } from "@/lib/workspace/provider";
import { useInterview } from "@/lib/workspace/queries";

export function InterviewScreen({ sessionId }: { sessionId: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const { paths } = useWorkspace();
  const { data, isPending, error, refetch } = useInterview(sessionId);
  const hasReport = data?.status === "completed" || data?.status === "abandoned";

  useEffect(() => {
    if (hasReport) router.replace(paths.report(sessionId));
  }, [hasReport, paths, router, sessionId]);

  if (isPending || hasReport) return <LoadingState />;
  if (!data) return <ErrorState error={error} onRetry={() => void refetch()} />;
  if (isInterviewOpen(data)) return <LiveInterview key={sessionId} interview={data} />;

  return (
    <EmptyState
      title={t(data.status === "failed" ? "interview.failedTitle" : "interview.expiredTitle")}
      description={t(data.status === "failed" ? "interview.failedBody" : "interview.expiredBody")}
      action={
        <Link href={paths.newInterview} className={buttonVariants()}>
          {t("nav.newInterview")}
        </Link>
      }
    />
  );
}
