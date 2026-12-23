"use client";

import { useEffect, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { SetupOptions } from "@/components/interview/setup-options";
import { DurationSelect } from "@/components/templates/duration-select";
import { QuestionsEditor } from "@/components/templates/questions-editor";
import { TopicsEditor } from "@/components/templates/topics-editor";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { TemplateContent } from "@/lib/api/templates";
import { useI18n } from "@/lib/i18n/provider";
import { cleanContent, findProblems, isSameContent, MAX_QUESTIONS } from "@/lib/templates/content";
import { errorMessage } from "@/lib/utils/error-message";

export function TemplateEditor({
  initial,
  canSaveUnchanged = false,
  isReadOnly = false,
  isSaving,
  error,
  onSave,
  onDirtyChange,
}: {
  /** The content that is stored now. */
  initial: TemplateContent;
  /** A generated draft is confirmed by a save, even without a change. */
  canSaveUnchanged?: boolean;
  isReadOnly?: boolean;
  isSaving: boolean;
  error: unknown;
  onSave: (content: TemplateContent) => void;
  onDirtyChange?: (isDirty: boolean) => void;
}) {
  const { t } = useI18n();
  const [content, setContent] = useState(initial);
  const [hasTried, setHasTried] = useState(false);
  const { template } = content;
  const problems = findProblems(content);
  const isDirty = !isReadOnly && !isSameContent(content, initial);
  const changeTemplate = (changes: Partial<TemplateContent["template"]>) =>
    setContent((current) => ({ ...current, template: { ...current.template, ...changes } }));

  useEffect(() => onDirtyChange?.(isDirty), [isDirty, onDirtyChange]);

  useEffect(() => {
    if (!isDirty || isSaving) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty, isSaving]);

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setHasTried(true);
        if (problems.length === 0) onSave(cleanContent(content));
      }}
    >
      <fieldset disabled={isReadOnly || isSaving} className="min-w-0 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>{t("template.general")}</h2>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="template-title">{t("template.title")}</Label>
              <Input
                id="template-title"
                maxLength={200}
                value={content.title}
                onChange={(event) => setContent({ ...content, title: event.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="template-description">{t("template.descriptionField")}</Label>
              <Textarea
                id="template-description"
                maxLength={2000}
                value={content.description}
                onChange={(event) => setContent({ ...content, description: event.target.value })}
              />
            </div>
            <SetupOptions
              value={template}
              isDisabled={isReadOnly || isSaving}
              onChange={({ level, language }) => changeTemplate({ level, language })}
            />
            <DurationSelect
              value={template.duration_minutes}
              disabled={isReadOnly || isSaving}
              onChange={(minutes) => changeTemplate({ duration_minutes: minutes })}
            />
            <div className="space-y-2">
              <Label htmlFor="template-question-count">{t("template.questionCount")}</Label>
              <Input
                id="template-question-count"
                type="number"
                min={1}
                max={MAX_QUESTIONS}
                className="w-24"
                value={template.question_count || ""}
                onChange={(event) => changeTemplate({ question_count: Number(event.target.value) })}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              <h2>{t("template.topics")}</h2>
            </CardTitle>
            <CardDescription>{t("template.topicsHint")}</CardDescription>
          </CardHeader>
          <CardContent>
            <TopicsEditor
              template={template}
              isDisabled={isReadOnly || isSaving}
              onChange={changeTemplate}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              <h2>{t("template.questions")}</h2>
            </CardTitle>
            <CardDescription>{t("template.questionsHint")}</CardDescription>
          </CardHeader>
          <CardContent>
            <QuestionsEditor
              template={template}
              isDisabled={isReadOnly || isSaving}
              onChange={(questions) => changeTemplate({ custom_questions: questions })}
            />
          </CardContent>
        </Card>
      </fieldset>

      {!isReadOnly && (
        <div className="mt-6 space-y-4">
          {hasTried && problems.length > 0 && (
            <Alert variant="destructive">
              <AlertTitle>{t("template.fix")}</AlertTitle>
              <AlertDescription>
                <ul className="list-disc pl-4">
                  {problems.map((problem) => (
                    <li key={problem}>{t(problem)}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          )}
          {error !== null && (
            <p role="alert" className="text-sm text-destructive">
              {errorMessage(error, t)}
            </p>
          )}
          <Button type="submit" size="lg" disabled={isSaving || (!isDirty && !canSaveUnchanged)}>
            {t(isSaving ? "auth.saving" : "template.save")}
          </Button>
        </div>
      )}
    </form>
  );
}
