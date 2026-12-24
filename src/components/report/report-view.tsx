"use client";

import Link from "next/link";
import { PageHeader } from "@/components/common/states";
import { SessionTopicReasons } from "@/components/knowledge/topic-reasons";
import { DeleteInterview } from "@/components/report/delete-interview";
import { FeedbackForm } from "@/components/report/feedback-form";
import { ReportSources } from "@/components/report/report-sources";
import { TopicCard } from "@/components/report/topic-card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { Interview, Report } from "@/lib/api/interviews";
import { formatDate } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/provider";
import { useFeatures } from "@/lib/workspace/features";
import { useWorkspace } from "@/lib/workspace/provider";

export function ReportView({
  interview,
  report,
}: {
  interview: Interview;
  report: Report;
}) {
  const { t, locale } = useI18n();
  const { workspace, paths, permissions } = useWorkspace();
  const { quizzes } = useFeatures(workspace.id);
  const canPractise = quizzes && permissions.canTrainAlone;
  const hasScores = report.topics.length > 0;
  const isFinal =
    report.status !== "collecting" && report.status !== "generating";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title={interview.title}
        description={[
          t(`level.${interview.level}`),
          t(`language.${interview.language}`),
          formatDate(interview.finished_at ?? interview.created_at, locale),
        ].join(" · ")}
        action={
          <Link
            href={paths.transcript(interview.id)}
            className={buttonVariants({ variant: "outline" })}
          >
            {t("report.transcript")}
          </Link>
        }
      />

      {report.status === "not_assessed" || report.status === "failed" ? (
        <Alert>
          <AlertTitle>{t(`report.${report.status}Title`)}</AlertTitle>
          <AlertDescription>
            {t(`report.${report.status}Body`)}
          </AlertDescription>
        </Alert>
      ) : (
        <OverallResult report={report} />
      )}

      {report.status === "generating" && (
        <p role="status" className="text-sm text-muted-foreground">
          {t("report.textsPending")}
        </p>
      )}
      {report.status === "ready_without_narrative" && (
        <p className="text-sm text-muted-foreground">
          {t("report.noNarrative")}
        </p>
      )}

      <SessionTopicReasons sessionId={interview.id} />

      {hasScores && (
        <section aria-labelledby="report-topics" className="space-y-4">
          <h2 id="report-topics" className="text-xl font-semibold">
            {t("report.topics")}
          </h2>
          {report.topics.map((topic) => (
            <TopicCard
              key={topic.topic_id}
              topic={topic}
              transcriptPath={paths.transcript(interview.id)}
              quizPath={canPractise ? paths.newQuiz(interview.id, topic.topic_id) : undefined}
            />
          ))}
        </section>
      )}

      {hasScores && <ReportSources sessionId={interview.id} />}
      {hasScores && isFinal && <FeedbackForm sessionId={interview.id} />}

      <div className="flex flex-wrap gap-3">
        {permissions.canTrainAlone && (
          <Link href={paths.newInterview} className={buttonVariants()}>
            {t("nav.newInterview")}
          </Link>
        )}
        <DeleteInterview sessionId={interview.id} />
      </div>
    </div>
  );
}

function OverallResult({ report }: { report: Report }) {
  const { t } = useI18n();
  const missing = report.topics.filter(
    ({ required, verdict }) => required && verdict === "not_assessed",
  );
  const score = report.overall_score;

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t("report.overall")}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {score !== null ? (
          <>
            <p className="text-4xl font-semibold">{score}%</p>
            <Progress value={score} aria-label={t("report.overall")} />
          </>
        ) : (
          <div className="space-y-2">
            <p className="font-medium">{t("report.partialTitle")}</p>
            <p className="text-sm text-muted-foreground">
              {t("report.partialBody")}
            </p>
            {missing.length > 0 && (
              <ul className="list-disc pl-5 text-sm">
                {missing.map(({ topic_id: id, title }) => (
                  <li key={id}>{title}</li>
                ))}
              </ul>
            )}
          </div>
        )}
        {report.summary && (
          <p className="text-sm whitespace-pre-wrap">{report.summary}</p>
        )}
      </CardContent>
    </Card>
  );
}
