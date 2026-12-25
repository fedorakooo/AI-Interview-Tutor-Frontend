"use client";

import Link from "next/link";
import { LimitReached } from "@/components/billing/limit-reached";
import { UsageCard } from "@/components/billing/usage-card";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "@/components/common/states";
import { InterviewRow } from "@/components/interview/interview-row";
import { SelfTrainingLinks } from "@/components/interview/self-training-links";
import { buttonVariants } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";
import { canStartInterview, getInterviewLimit } from "@/lib/workspace/limits";
import { useWorkspace } from "@/lib/workspace/provider";
import { useEntitlements, useInterviews } from "@/lib/workspace/queries";

const RECENT = 5;

export function OverviewScreen() {
  const { t } = useI18n();
  const { workspace, paths, permissions } = useWorkspace();
  const entitlements = useEntitlements();
  const interviews = useInterviews();
  const recent = interviews.data?.pages[0]?.interviews.slice(0, RECENT);

  const limit = entitlements.data && getInterviewLimit(entitlements.data);
  const canStart = permissions.canTrainAlone && (!limit || canStartInterview(limit));

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title={workspace.kind === "personal" ? t("workspace.personal") : workspace.name}
        description={t("overview.description")}
        action={
          canStart && (
            <Link href={paths.newInterview} className={buttonVariants({ size: "lg" })}>
              {t("nav.newInterview")}
            </Link>
          )
        }
      />

      {!permissions.canTrainAlone && (
        <EmptyState
          title={t("setup.disabledTitle")}
          description={t("setup.disabledBody")}
          action={<SelfTrainingLinks />}
        />
      )}

      {permissions.canViewBilling &&
        (entitlements.isPending ? (
          <LoadingState rows={1} />
        ) : !entitlements.data ? (
          <ErrorState error={entitlements.error} onRetry={() => void entitlements.refetch()} />
        ) : limit && canStartInterview(limit) ? (
          <UsageCard entitlements={entitlements.data} />
        ) : (
          <LimitReached entitlements={entitlements.data} />
        ))}

      <section aria-labelledby="recent" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 id="recent" className="text-xl font-semibold">
            {t("overview.recent")}
          </h2>
          <Link href={paths.interviews} className="text-sm underline underline-offset-4">
            {t("overview.all")}
          </Link>
        </div>
        {interviews.isPending ? (
          <LoadingState />
        ) : !recent ? (
          <ErrorState error={interviews.error} onRetry={() => void interviews.refetch()} />
        ) : recent.length === 0 ? (
          <EmptyState title={t("history.emptyTitle")} description={t("history.emptyBody")} />
        ) : (
          <ul className="divide-y overflow-hidden rounded-xl border">
            {recent.map((interview) => (
              <InterviewRow key={interview.id} interview={interview} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
