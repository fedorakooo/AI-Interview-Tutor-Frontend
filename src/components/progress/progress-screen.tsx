"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
} from "@/components/common/states";
import { VerdictBadge } from "@/components/report/verdict-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { TopicProgress } from "@/lib/api/interviews";
import { formatDate } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/provider";
import { useWorkspace } from "@/lib/workspace/provider";
import { useTrainingProgress } from "@/lib/workspace/queries";

const TopicChart = dynamic(
  () => import("./topic-chart").then((module) => module.TopicChart),
  {
    ssr: false,
    loading: () => <Skeleton className="h-40 w-full" />,
  },
);

/** Two templates can use the same topic id, so it identifies a topic only together with the template. */
export function topicKey({
  template_id: templateId,
  topic_id: topicId,
}: TopicProgress): string {
  return `${templateId ?? "text"}:${topicId}`;
}

export function ProgressScreen() {
  const { t } = useI18n();
  const { data, isPending, error, refetch } = useTrainingProgress();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title={t("nav.progress")}
        description={t("progress.description")}
      />
      {isPending ? (
        <LoadingState />
      ) : !data ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : data.topics.length === 0 ? (
        <EmptyState
          title={t("progress.emptyTitle")}
          description={t("progress.emptyBody")}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {data.topics.map((topic) => (
            <TopicProgressCard key={topicKey(topic)} topic={topic} />
          ))}
        </div>
      )}
    </div>
  );
}

function TopicProgressCard({ topic }: { topic: TopicProgress }) {
  const { t, locale } = useI18n();
  const { paths } = useWorkspace();
  const assessed = topic.results.filter(
    ({ verdict }) => verdict !== "not_assessed",
  );
  const hasChart = assessed.length > 1;
  const partialCount = topic.results.filter(
    (result) => result.is_report_partial,
  ).length;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2">
          <h2>{topic.title}</h2>
          {topic.change && (
            <Badge variant="secondary">{t(`progress.${topic.change}`)}</Badge>
          )}
          {topic.is_recurring_weakness && (
            <Badge variant="destructive">{t("progress.recurring")}</Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {hasChart ? (
          <TopicChart topic={topic} />
        ) : (
          <p className="text-sm text-muted-foreground">
            {t("progress.needMore")}
          </p>
        )}
        {/* The table can be closed, and a point has its details only under a pointer. */}
        {partialCount > 0 && (
          <p className="text-sm text-muted-foreground">
            {t("progress.partialCount", {
              count: partialCount,
              total: topic.results.length,
            })}
            {/* A result without a verdict has no point. */}
            {hasChart &&
              assessed.some((result) => result.is_report_partial) &&
              ` ${t("progress.partialPoints")}`}
          </p>
        )}
        <details open={!hasChart}>
          <summary className="cursor-pointer text-sm font-medium">
            {t("progress.table")}
          </summary>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("progress.date")}</TableHead>
                <TableHead>{t("setup.level")}</TableHead>
                <TableHead>{t("progress.result")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {topic.results.toReversed().map((result) => (
                <TableRow key={result.session_id}>
                  <TableCell>
                    <Link
                      href={paths.report(result.session_id)}
                      className="underline underline-offset-4"
                    >
                      {formatDate(result.finished_at, locale)}
                    </Link>
                  </TableCell>
                  <TableCell>{t(`level.${result.level}`)}</TableCell>
                  <TableCell className="space-y-1 whitespace-normal">
                    <VerdictBadge verdict={result.verdict} />
                    {result.is_assisted && (
                      <span className="block text-xs text-muted-foreground">
                        {t("report.withHint")}
                      </span>
                    )}
                    {result.is_report_partial && (
                      <span className="block text-xs text-muted-foreground">
                        {t("progress.partial")}
                      </span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </details>
      </CardContent>
    </Card>
  );
}
