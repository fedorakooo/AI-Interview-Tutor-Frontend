"use client";

import Link from "next/link";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "@/components/common/states";
import { SkillCard } from "@/components/knowledge/skill-card";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useI18n } from "@/lib/i18n/provider";
import { useKnowledgeProfile } from "@/lib/knowledge/queries";
import { useWorkspace } from "@/lib/workspace/provider";

export function KnowledgeScreen() {
  const { t } = useI18n();
  const { paths, permissions } = useWorkspace();
  const { data, isPending, error, refetch } = useKnowledgeProfile();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title={t("knowledge.title")} description={t("knowledge.description")} />
      {isPending ? (
        <LoadingState />
      ) : !data ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : data.skills.length === 0 ? (
        <EmptyState
          title={t("knowledge.emptyTitle")}
          description={t("knowledge.emptyBody")}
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
          {permissions.canTrainAlone && (
            <Card>
              <CardHeader>
                <CardTitle>
                  <h2>{t("adaptive.title")}</h2>
                </CardTitle>
                <CardDescription>{t("adaptive.body")}</CardDescription>
              </CardHeader>
              <CardContent>
                <Link href={paths.adaptiveInterview} className={buttonVariants()}>
                  {t("adaptive.open")}
                </Link>
              </CardContent>
            </Card>
          )}
          <ul className="grid gap-4 lg:grid-cols-2">
            {data.skills.map((skill) => (
              <li key={skill.key}>
                <SkillCard skill={skill} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
