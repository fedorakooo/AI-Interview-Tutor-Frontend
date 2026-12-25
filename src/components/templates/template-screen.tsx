"use client";

import Link from "next/link";
import { useState } from "react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "@/components/common/states";
import { TemplateBadges } from "@/components/templates/template-badges";
import { TemplateEditor } from "@/components/templates/template-editor";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";
import {
  useArchiveTemplate,
  usePublishTemplate,
  useSaveDraft,
  useTemplate,
  type TemplateDetails,
} from "@/lib/templates/queries";
import { errorMessage } from "@/lib/utils/error-message";
import { useWorkspace } from "@/lib/workspace/provider";

export function TemplateScreen({ templateId }: { templateId: string }) {
  const { t } = useI18n();
  const { paths, permissions } = useWorkspace();
  const { data, error, isPending, refetch } = useTemplate(templateId);
  if (!permissions.canManageTemplates) {
    return <EmptyState title={t("organization.managersOnly")} />;
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link href={paths.templates} className="text-sm underline underline-offset-4">
        {t("template.back")}
      </Link>
      {isPending ? (
        <LoadingState />
      ) : data ? (
        <TemplateView details={data} />
      ) : (
        <ErrorState error={error} onRetry={() => void refetch()} />
      )}
    </div>
  );
}

function TemplateView({ details }: { details: TemplateDetails }) {
  const { t } = useI18n();
  const { template, content, needsReview } = details;
  const save = useSaveDraft(template.id);
  const publish = usePublishTemplate(template.id);
  const [isDirty, setIsDirty] = useState(false);
  const isArchived = template.status === "archived";

  return (
    <>
      <PageHeader
        title={content.title}
        description={content.description}
        action={<TemplateBadges template={template} />}
      />
      {isArchived && (
        <Alert>
          <AlertTitle>{t("template.archivedTitle")}</AlertTitle>
          <AlertDescription>{t("template.archivedBody")}</AlertDescription>
        </Alert>
      )}
      {!isArchived && needsReview && (
        <Alert>
          <AlertTitle>{t("template.reviewTitle")}</AlertTitle>
          <AlertDescription>{t("template.reviewBody")}</AlertDescription>
        </Alert>
      )}
      <TemplateEditor
        initial={content}
        canSaveUnchanged={needsReview}
        isReadOnly={isArchived}
        isSaving={save.isPending}
        error={save.error}
        onSave={(next) => {
          publish.reset();
          save.mutate(next);
        }}
        onDirtyChange={setIsDirty}
      />
      {!isArchived && (
        <section aria-labelledby="publication" className="space-y-3 rounded-lg border p-4">
          <h2 id="publication" className="font-medium">
            {t("template.publication")}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t(
              isDirty || needsReview
                ? "template.saveFirst"
                : template.has_draft
                  ? "template.publishHint"
                  : "template.nothingToPublish",
            )}
          </p>
          {save.isSuccess && !isDirty && !publish.isSuccess && (
            <p role="status" className="text-sm">
              {t("profile.saved")}
            </p>
          )}
          {publish.isError && (
            <p role="alert" className="text-sm text-destructive">
              {errorMessage(publish.error, t)}
            </p>
          )}
          {publish.isSuccess && (
            <p role="status" className="text-sm">
              {t("template.published", { number: publish.data.number })}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={
                isDirty || needsReview || !template.has_draft || publish.isPending || save.isPending
              }
              onClick={() => publish.mutate()}
            >
              {t("template.publish")}
            </Button>
            <ArchiveTemplate templateId={template.id} />
          </div>
        </section>
      )}
    </>
  );
}

function ArchiveTemplate({ templateId }: { templateId: string }) {
  const { t } = useI18n();
  const archive = useArchiveTemplate(templateId);
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Button
        variant="destructive"
        onClick={() => {
          archive.reset();
          setIsOpen(true);
        }}
      >
        {t("template.archive")}
      </Button>
      <ConfirmDialog
        open={isOpen}
        title={t("template.archiveTitle")}
        description={t("template.archiveBody")}
        action={t("template.archive")}
        error={archive.isError ? errorMessage(archive.error, t) : null}
        isPending={archive.isPending}
        onClose={() => setIsOpen(false)}
        onConfirm={() => archive.mutate()}
      />
    </>
  );
}
