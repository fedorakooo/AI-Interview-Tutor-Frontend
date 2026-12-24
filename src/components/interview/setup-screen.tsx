"use client";

import { useState } from "react";
import { LimitReached } from "@/components/billing/limit-reached";
import { EmptyState, LoadingState, PageHeader } from "@/components/common/states";
import { AdaptiveSetup } from "@/components/interview/adaptive-setup";
import { CatalogueSetup } from "@/components/interview/catalogue-setup";
import { JobSetup } from "@/components/interview/job-setup";
import { SelfTrainingLinks } from "@/components/interview/self-training-links";
import type { SetupOptionsValue } from "@/components/interview/setup-options";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useI18n } from "@/lib/i18n/provider";
import type { SetupRequest, SetupSource } from "@/lib/interview/setup-request";
import { useFeatures } from "@/lib/workspace/features";
import { canStartInterview, getInterviewLimit } from "@/lib/workspace/limits";
import { useWorkspace } from "@/lib/workspace/provider";
import { useEntitlements } from "@/lib/workspace/queries";

export function SetupScreen({ request = {} }: { request?: SetupRequest }) {
  const { t, locale } = useI18n();
  const { workspace, permissions } = useWorkspace();
  const { knowledge } = useFeatures(workspace.id);
  const entitlements = useEntitlements();
  const [chosen, setChosen] = useState(request.options ?? null);
  const [chosenSource, setSource] = useState(request.source ?? "catalogue");
  // An old address can ask for the tab that the Backend does not have.
  const source = chosenSource === "adaptive" && !knowledge ? "catalogue" : chosenSource;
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
      {data && limit && !canStartInterview(limit) ? (
        <LimitReached entitlements={data} />
      ) : (
        <>
          {limit?.kind === "available" && (
            <p className="text-sm text-muted-foreground">
              {t("setup.left", { remaining: limit.remaining })}
            </p>
          )}
          <Tabs value={source} onValueChange={(value) => setSource(value as SetupSource)}>
            <TabsList className="h-auto! flex-wrap">
              <TabsTrigger value="catalogue">{t("setup.fromCatalogue")}</TabsTrigger>
              <TabsTrigger value="job">{t("setup.fromJob")}</TabsTrigger>
              {knowledge && <TabsTrigger value="adaptive">{t("adaptive.tab")}</TabsTrigger>}
            </TabsList>
            <TabsContent value="catalogue" keepMounted className="mt-6">
              <CatalogueSetup
                options={options}
                initialTemplateId={request.templateId}
                onOptionsChange={setChosen}
              />
            </TabsContent>
            <TabsContent value="job" keepMounted className="mt-6">
              <JobSetup options={options} onOptionsChange={setChosen} />
            </TabsContent>
            {knowledge && (
              <TabsContent value="adaptive" className="mt-6">
                <AdaptiveSetup
                  options={options}
                  onOptionsChange={setChosen}
                  onOrdinaryTraining={() => setSource("catalogue")}
                />
              </TabsContent>
            )}
          </Tabs>
        </>
      )}
    </div>
  );
}
