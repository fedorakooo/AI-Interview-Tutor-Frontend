"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/states";
import { DraftReview } from "@/components/interview/draft-review";
import { SetupError } from "@/components/interview/setup-error";
import { SetupOptions, type SetupOptionsValue } from "@/components/interview/setup-options";
import { TopicReasonList } from "@/components/knowledge/topic-reasons";
import { Button } from "@/components/ui/button";
import { knowledgeApi, type AdaptiveRefusal } from "@/lib/api/knowledge";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import { useI18n } from "@/lib/i18n/provider";
import { useAdaptiveInterview } from "@/lib/knowledge/queries";
import { queryKeys } from "@/lib/query-keys";
import { useWorkspace } from "@/lib/workspace/provider";

const REFUSALS: Record<AdaptiveRefusal, { title: TranslationKey; body: TranslationKey }> = {
  not_enough_data: { title: "adaptive.notEnoughTitle", body: "adaptive.notEnoughBody" },
  no_gaps: { title: "adaptive.noGapsTitle", body: "adaptive.noGapsBody" },
};

export function AdaptiveSetup({
  options,
  onOptionsChange,
  onOrdinaryTraining,
}: {
  options: SetupOptionsValue;
  onOptionsChange: (options: SetupOptionsValue) => void;
  onOrdinaryTraining: () => void;
}) {
  const { t } = useI18n();
  const { workspace } = useWorkspace();
  const queryClient = useQueryClient();
  const { data, isPending, error, refetch } = useAdaptiveInterview();
  const create = useMutation({
    mutationFn: () => knowledgeApi.createAdaptiveInterview(workspace.id, options),
    // A refusal can mean that the topics on the screen are out of date.
    onError: () =>
      queryClient.invalidateQueries({
        queryKey: queryKeys.workspace.adaptiveInterview(workspace.id),
      }),
  });

  if (create.data) {
    const { draft, reasons } = create.data;
    return (
      <DraftReview
        key={draft.id}
        draft={draft}
        reasons={reasons}
        backLabel="adaptive.back"
        onBack={create.reset}
      />
    );
  }
  if (isPending) return <LoadingState />;
  if (!data) return <ErrorState error={error} onRetry={() => void refetch()} />;
  if (!data.is_available) {
    const texts = REFUSALS[data.refusal ?? "not_enough_data"];
    return (
      <EmptyState
        title={t(texts.title)}
        description={t(texts.body)}
        action={<Button onClick={onOrdinaryTraining}>{t("adaptive.ordinary")}</Button>}
      />
    );
  }

  return (
    <div className="space-y-6">
      <SetupOptions
        value={options}
        isDisabled={create.isPending}
        onChange={onOptionsChange}
      />
      <section aria-labelledby="adaptive-topics" className="space-y-3">
        <h2 id="adaptive-topics" className="font-medium">
          {t("adaptive.topics")}
        </h2>
        <TopicReasonList reasons={data.topics} />
      </section>
      {create.isError && <SetupError error={create.error} />}
      {create.isPending && (
        <p role="status" className="text-sm text-muted-foreground">
          {t("adaptive.wait")}
        </p>
      )}
      <Button size="lg" disabled={create.isPending} onClick={() => create.mutate()}>
        {t(create.isPending ? "setup.planning" : "adaptive.prepare")}
      </Button>
    </div>
  );
}
