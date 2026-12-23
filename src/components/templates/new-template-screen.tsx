"use client";

import { useState } from "react";
import { EmptyState, PageHeader } from "@/components/common/states";
import { SetupError } from "@/components/interview/setup-error";
import { SetupOptions, type SetupOptionsValue } from "@/components/interview/setup-options";
import { DurationSelect } from "@/components/templates/duration-select";
import { TemplateEditor } from "@/components/templates/template-editor";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { MAX_JOB_TEXT_LENGTH } from "@/lib/api/interviews";
import type { TemplateDuration } from "@/lib/api/templates";
import { useI18n } from "@/lib/i18n/provider";
import { createContent } from "@/lib/templates/content";
import { useCreateTemplate, useCreateTemplateFromText } from "@/lib/templates/queries";
import { useWorkspace } from "@/lib/workspace/provider";

export function NewTemplateScreen() {
  const { t } = useI18n();
  const { permissions } = useWorkspace();
  if (!permissions.canManageTemplates) {
    return <EmptyState title={t("organization.managersOnly")} />;
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title={t("template.new")} description={t("template.newBody")} />
      <Tabs defaultValue="text">
        <TabsList>
          <TabsTrigger value="text">{t("template.fromText")}</TabsTrigger>
          <TabsTrigger value="manual">{t("template.manual")}</TabsTrigger>
        </TabsList>
        <TabsContent value="text" keepMounted className="mt-6">
          <TemplateFromText />
        </TabsContent>
        <TabsContent value="manual" keepMounted className="mt-6">
          <ManualTemplate />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function TemplateFromText() {
  const { t, locale } = useI18n();
  const create = useCreateTemplateFromText();
  const [chosen, setChosen] = useState<SetupOptionsValue | null>(null);
  const [duration, setDuration] = useState<TemplateDuration | null>(null);
  const [text, setText] = useState("");
  const options = chosen ?? { level: "middle", language: locale };
  const length = text.trim().length;
  const isTooLong = length > MAX_JOB_TEXT_LENGTH;

  return (
    <form
      className="space-y-6"
      onSubmit={(event) => {
        event.preventDefault();
        create.mutate({ text: text.trim(), ...options, duration_minutes: duration });
      }}
    >
      <SetupOptions value={options} onChange={setChosen} />
      <DurationSelect value={duration} canBeProposed onChange={setDuration} />
      <div className="space-y-2">
        <Label htmlFor="template-text">{t("template.text")}</Label>
        <Textarea
          id="template-text"
          rows={12}
          className="max-h-96"
          value={text}
          disabled={create.isPending}
          aria-describedby="template-text-hint"
          aria-invalid={isTooLong || undefined}
          onChange={(event) => setText(event.target.value)}
        />
        <p id="template-text-hint" className="text-sm text-muted-foreground">
          {t("template.textHint")} {length} / {MAX_JOB_TEXT_LENGTH}
        </p>
      </div>
      {create.isError && <SetupError error={create.error} />}
      {create.isPending && (
        <p role="status" className="text-sm text-muted-foreground">
          {t("template.wait")}
        </p>
      )}
      <Button
        type="submit"
        size="lg"
        disabled={length === 0 || isTooLong || create.isPending || create.isSuccess}
      >
        {t(create.isPending ? "setup.planning" : "template.makeDraft")}
      </Button>
    </form>
  );
}

function ManualTemplate() {
  const { locale } = useI18n();
  const create = useCreateTemplate();
  const [initial] = useState(() => createContent({ level: "middle", language: locale }));
  return (
    <TemplateEditor
      initial={initial}
      isSaving={create.isPending || create.isSuccess}
      error={create.error}
      onSave={(content) => create.mutate(content)}
    />
  );
}
