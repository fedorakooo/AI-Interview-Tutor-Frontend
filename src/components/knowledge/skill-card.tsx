"use client";

import Link from "next/link";
import { VerdictBadge } from "@/components/report/verdict-badge";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { Skill, SkillEvidence } from "@/lib/api/knowledge";
import { formatDate } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/provider";
import { useFeatures } from "@/lib/workspace/features";
import { useWorkspace } from "@/lib/workspace/provider";

export function SkillCard({ skill }: { skill: Skill }) {
  const { t, locale } = useI18n();
  const { workspace, paths, permissions } = useWorkspace();
  const { quizzes } = useFeatures(workspace.id);
  const { name, level, score, change, gap, evidence } = skill;
  const latest = evidence.at(-1);

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2">
          <h2>{name}</h2>
          {/* The gap says the same about a skill without a result. */}
          {gap !== "not_assessed" && <VerdictBadge verdict={level} />}
          {change && <Badge variant="secondary">{t(`progress.${change}`)}</Badge>}
          {gap && <Badge variant="outline">{t(`knowledge.gap.${gap}`)}</Badge>}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {score !== null ? (
          <div className="space-y-2">
            <p>{t("knowledge.score", { score })}</p>
            <Progress value={score} aria-label={name} />
          </div>
        ) : (
          <p className="text-muted-foreground">{t("knowledge.noScore")}</p>
        )}
        {skill.checked_at && (
          <p className="text-muted-foreground">
            {t("knowledge.checked", { date: formatDate(skill.checked_at, locale) })}
          </p>
        )}
        {skill.is_outdated && <p>{t("knowledge.outdated")}</p>}
        {evidence.length > 0 && (
          <details>
            <summary className="cursor-pointer font-medium">
              {t("knowledge.evidence", { count: evidence.length })}
            </summary>
            <ul className="mt-2 space-y-3">
              {evidence.toReversed().map((item) => (
                <EvidenceItem key={`${item.session_id}:${item.topic_id}`} item={item} />
              ))}
            </ul>
          </details>
        )}
        {gap === "weak" && latest && quizzes && permissions.canTrainAlone && (
          <Link
            href={paths.newQuiz(latest.session_id, latest.topic_id)}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            {t("knowledge.practise")}
          </Link>
        )}
      </CardContent>
    </Card>
  );
}

function EvidenceItem({ item }: { item: SkillEvidence }) {
  const { t, locale } = useI18n();
  const { paths } = useWorkspace();
  return (
    <li className="space-y-1 border-l-2 pl-3">
      <Link href={paths.report(item.session_id)} className="underline underline-offset-4">
        {item.title}, {formatDate(item.checked_at, locale)}
      </Link>
      <p className="flex flex-wrap items-center gap-2 text-muted-foreground">
        <VerdictBadge verdict={item.result} />
        {t(`level.${item.interview_level}`)}
        {item.is_assisted && <span>· {t("report.withHint")}</span>}
        {item.source === "generated" && <span>· {t("knowledge.fromText")}</span>}
      </p>
    </li>
  );
}
