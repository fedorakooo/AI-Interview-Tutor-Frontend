"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { TemplateContent, TemplateQuestion } from "@/lib/api/templates";
import { useI18n } from "@/lib/i18n/provider";
import { MAX_CUSTOM_QUESTIONS } from "@/lib/templates/content";

export function QuestionsEditor({
  template,
  isDisabled,
  onChange,
}: {
  template: TemplateContent["template"];
  isDisabled: boolean;
  onChange: (questions: TemplateQuestion[]) => void;
}) {
  const { t } = useI18n();
  const { topics, custom_questions: questions = [] } = template;
  const items = topics.map((topic, index) => ({
    value: topic.id,
    label: topic.skill || t("template.topicNumber", { number: index + 1 }),
  }));
  const change = (changed: number, changes: Partial<TemplateQuestion>) =>
    onChange(questions.map((item, index) => (index === changed ? { ...item, ...changes } : item)));

  return (
    <div className="space-y-4">
      {questions.length > 0 && (
        <ol className="space-y-4">
          {questions.map((question, index) => (
            <li
              key={index}
              aria-label={t("template.questionNumber", { number: index + 1 })}
              className="space-y-3 rounded-lg border p-3"
            >
              <div className="space-y-2">
                <Label htmlFor={`question-${index}`}>
                  {t("template.questionNumber", { number: index + 1 })}
                </Label>
                <Textarea
                  id={`question-${index}`}
                  maxLength={1000}
                  value={question.text}
                  onChange={(event) => change(index, { text: event.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor={`answer-${index}`}>{t("template.referenceAnswer")}</Label>
                <Textarea
                  id={`answer-${index}`}
                  maxLength={2000}
                  value={question.reference_answer ?? ""}
                  onChange={(event) => change(index, { reference_answer: event.target.value })}
                />
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Select
                  items={items}
                  value={question.focus_id}
                  disabled={isDisabled}
                  onValueChange={(topicId) => topicId && change(index, { focus_id: topicId })}
                >
                  <SelectTrigger aria-label={t("template.questionTopic", { number: index + 1 })}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {items.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Label className="flex items-center gap-2 font-normal">
                  <Checkbox
                    checked={question.required}
                    disabled={isDisabled}
                    onCheckedChange={(isRequired) => change(index, { required: isRequired })}
                  />
                  {t("template.questionRequired")}
                </Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={isDisabled}
                  aria-label={t("template.removeQuestion", { number: index + 1 })}
                  onClick={() => onChange(questions.filter((_, item) => item !== index))}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </li>
          ))}
        </ol>
      )}
      <Button
        type="button"
        variant="outline"
        disabled={isDisabled || questions.length >= MAX_CUSTOM_QUESTIONS}
        onClick={() =>
          topics[0] &&
          onChange([...questions, { focus_id: topics[0].id, text: "", required: false }])
        }
      >
        <Plus />
        {t("template.addQuestion")}
      </Button>
    </div>
  );
}
