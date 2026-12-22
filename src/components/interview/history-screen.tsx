"use client";

import Link from "next/link";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "@/components/common/states";
import { InterviewRow } from "@/components/interview/interview-row";
import { Button, buttonVariants } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";
import { errorMessage } from "@/lib/utils/error-message";
import { useWorkspace } from "@/lib/workspace/provider";
import { useInterviews } from "@/lib/workspace/queries";

export function HistoryScreen() {
  const { t } = useI18n();
  const { paths, permissions } = useWorkspace();
  const query = useInterviews();
  const interviews = query.data?.pages.flatMap((page) => page.interviews);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title={t("nav.history")} description={t("history.description")} />
      {query.isPending ? (
        <LoadingState />
      ) : !interviews ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : interviews.length === 0 ? (
        <EmptyState
          title={t("history.emptyTitle")}
          description={t("history.emptyBody")}
          action={
            permissions.canTrainAlone && (
              <Link href={paths.newInterview} className={buttonVariants()}>
                {t("nav.newInterview")}
              </Link>
            )
          }
        />
      ) : (
        <>
          <ul className="divide-y overflow-hidden rounded-xl border">
            {interviews.map((interview) => (
              <InterviewRow key={interview.id} interview={interview} />
            ))}
          </ul>
          {query.isFetchNextPageError && (
            <p role="alert" className="text-sm text-destructive">
              {errorMessage(query.error, t)}
            </p>
          )}
          {query.hasNextPage && (
            <Button
              variant="outline"
              disabled={query.isFetchingNextPage}
              onClick={() => void query.fetchNextPage()}
            >
              {t(query.isFetchingNextPage ? "common.loading" : "history.more")}
            </Button>
          )}
        </>
      )}
    </div>
  );
}
