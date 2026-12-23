"use client";

import { useState } from "react";
import { LimitReached } from "@/components/billing/limit-reached";
import { EmptyState, LoadingState, PageHeader } from "@/components/common/states";
import { CatalogueSetup } from "@/components/interview/catalogue-setup";
import { JobSetup } from "@/components/interview/job-setup";
import { SelfTrainingLinks } from "@/components/interview/self-training-links";
import type { SetupOptionsValue } from "@/components/interview/setup-options";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useI18n } from "@/lib/i18n/provider";
import { getInterviewLimit } from "@/lib/workspace/limits";
import { useWorkspace } from "@/lib/workspace/provider";
import { useEntitlements } from "@/lib/workspace/queries";

export function SetupScreen() {
  const { t, locale } = useI18n();
  const { permissions } = useWorkspace();
  const entitlements = useEntitlements();
  const [chosen, setChosen] = useState<SetupOptionsValue | null>(null);
  // Until the person chooses, the language of the interview follows the interface.
  const options = chosen ?? { level: "middle", language: locale };

  if (!permissions.canTrainAlone) {
    return (
      <EmptyState
        title={t("setup.disabledTitle")}
        description={t("setup.disabledBody")}
        action={<SelfTrainingLinks />}
      />
    );
  }
  if (permissions.canViewBilling && entitlements.isPending) return <LoadingState />;

  const { data } = entitlements;
  const limit = data && getInterviewLimit(data);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title={t("setup.title")} description={t("setup.description")} />
      {data && limit && limit.kind !== "available" ? (
        <LimitReached entitlements={data} />
      ) : (
        <>
          {limit?.kind === "available" && (
            <p className="text-sm text-muted-foreground">
              {t("setup.left", { remaining: limit.remaining })}
            </p>
          )}
          <Tabs defaultValue="catalogue">
            <TabsList>
              <TabsTrigger value="catalogue">{t("setup.fromCatalogue")}</TabsTrigger>
              <TabsTrigger value="job">{t("setup.fromJob")}</TabsTrigger>
            </TabsList>
            <TabsContent value="catalogue" keepMounted className="mt-6">
              <CatalogueSetup options={options} onOptionsChange={setChosen} />
            </TabsContent>
            <TabsContent value="job" keepMounted className="mt-6">
              <JobSetup options={options} onOptionsChange={setChosen} />
            </TabsContent>
          </Tabs>
        </>
      )}
    </div>
  );
}
