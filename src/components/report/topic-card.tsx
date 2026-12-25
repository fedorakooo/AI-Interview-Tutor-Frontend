"use client";

import { Lightbulb } from "lucide-react";
import Link from "next/link";
import { VerdictBadge } from "@/components/report/verdict-badge";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ReportTopic } from "@/lib/api/interviews";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import { useI18n } from "@/lib/i18n/provider";

function Points({ title, items }: { title: TranslationKey; items: string[] }) {
  const { t } = useI18n();
  if (items.length === 0) return null;
  return (
    <div>
      <h4 className="font-medium">{t(title)}</h4>
      <ul className="list-disc pl-5">
        {items.map((item, index) => (
          <li key={index}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

export function TopicCard({
  topic,
  transcriptPath,
  quizPath,
}: {
  topic: ReportTopic;
  transcriptPath: string;
  /** Where a quiz about this topic can be created. */
  quizPath?: string;
}) {
  const { t } = useI18n();
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2">
          <h3>{topic.title}</h3>
          <VerdictBadge verdict={topic.verdict} />
          {topic.required && <Badge variant="outline">{t("report.required")}</Badge>}
          {topic.is_assisted && (
            <Badge variant="outline">
              <Lightbulb /> {t("report.withHint")}
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {topic.explanation && <p className="whitespace-pre-wrap">{topic.explanation}</p>}
        <Points title="report.covered" items={topic.covered} />
        <Points title="report.missed" items={topic.missed} />
        {topic.improvement && (
          <div>
            <h4 className="font-medium">{t("report.improvement")}</h4>
            <p className="whitespace-pre-wrap">{topic.improvement}</p>
          </div>
        )}
        {quizPath && topic.verdict === "weak" && (
          <Link href={quizPath} className={buttonVariants({ variant: "outline", size: "sm" })}>
            {t("knowledge.practise")}
          </Link>
        )}
        {topic.answers.length > 0 && (
          <details>
            <summary className="cursor-pointer font-medium">{t("report.answers")}</summary>
            <ol className="mt-2 space-y-3">
              {topic.answers.map((answer) => (
                <li key={answer.answer_seq} className="space-y-1 border-l-2 pl-3">
                  <Link
                    href={`${transcriptPath}#message-${answer.answer_seq}`}
                    className="underline underline-offset-4"
                  >
                    {t("report.openAnswer")}
                  </Link>
                  {answer.is_skipped && (
                    <p className="text-muted-foreground">{t("report.skipped")}</p>
                  )}
                  {answer.is_assisted && (
                    <p className="text-muted-foreground">{t("report.withHint")}</p>
                  )}
                  {answer.quotes.map((quote, index) => (
                    <blockquote key={index} className="italic">
                      “{quote}”
                    </blockquote>
                  ))}
                </li>
              ))}
            </ol>
          </details>
        )}
      </CardContent>
    </Card>
  );
}
