"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { TemplateContent, TemplateTopic } from "@/lib/api/templates";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import { useI18n } from "@/lib/i18n/provider";
import {
  addTopic,
  changeTopic,
  MAX_TOPICS,
  removeTopic,
  shareEvenly,
  sumWeights,
} from "@/lib/templates/content";
import { cn } from "@/lib/utils";

type Template = TemplateContent["template"];

const TEXTS: { field: "what_to_learn" | "guidance"; label: TranslationKey }[] = [
  { field: "what_to_learn", label: "template.whatToLearn" },
  { field: "guidance", label: "template.guidance" },
];
const LISTS: { field: "must_cover" | "strong_signals" | "weak_signals"; label: TranslationKey }[] =
  [
    { field: "must_cover", label: "template.mustCover" },
    { field: "strong_signals", label: "template.strongSignals" },
    { field: "weak_signals", label: "template.weakSignals" },
  ];

export function TopicsEditor({
  template,
  isDisabled,
  onChange,
}: {
  template: Template;
  isDisabled: boolean;
  onChange: (template: Template) => void;
}) {
  const { t } = useI18n();
  const { topics } = template;
  const total = sumWeights(topics);

  return (
    <div className="space-y-4">
      <ol className="space-y-4">
        {topics.map((topic, index) => (
          <li key={topic.id}>
            <TopicFields
              topic={topic}
              number={index + 1}
              isOnly={topics.length === 1}
              isDisabled={isDisabled}
              onChange={(changes) => onChange(changeTopic(template, topic.id, changes))}
              onRemove={() => onChange(removeTopic(template, topic.id))}
            />
          </li>
        ))}
      </ol>
      <p role="status" className={cn("text-sm", total !== 100 && "text-destructive")}>
        {t("template.total", { total })}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={isDisabled || topics.length >= MAX_TOPICS}
          onClick={() => onChange(addTopic(template))}
        >
          <Plus />
          {t("template.addTopic")}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={isDisabled}
          onClick={() => onChange({ ...template, topics: shareEvenly(topics) })}
        >
          {t("template.shareEvenly")}
        </Button>
      </div>
    </div>
  );
}

function TopicFields({
  topic,
  number,
  isOnly,
  isDisabled,
  onChange,
  onRemove,
}: {
  topic: TemplateTopic;
  number: number;
  isOnly: boolean;
  isDisabled: boolean;
  onChange: (changes: Partial<Omit<TemplateTopic, "id">>) => void;
  onRemove: () => void;
}) {
  const { t } = useI18n();
  const getFieldId = (field: string) => `${topic.id}-${field}`;

  return (
    <div
      role="group"
      aria-label={t("template.topicNumber", { number })}
      className="space-y-3 rounded-lg border p-3"
    >
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-48 flex-1 space-y-2">
          <Label htmlFor={getFieldId("skill")}>{t("template.topicName")}</Label>
          <Input
            id={getFieldId("skill")}
            maxLength={120}
            value={topic.skill}
            onChange={(event) => onChange({ skill: event.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={getFieldId("weight")}>{t("template.weight")}</Label>
          <Input
            id={getFieldId("weight")}
            type="number"
            min={1}
            max={100}
            className="w-20"
            value={topic.weight || ""}
            onChange={(event) => onChange({ weight: Number(event.target.value) })}
          />
        </div>
        <Label className="flex h-8 items-center gap-2 font-normal">
          <Checkbox
            checked={topic.required}
            disabled={isDisabled}
            onCheckedChange={(isRequired) => onChange({ required: isRequired })}
          />
          {t("report.required")}
        </Label>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={isDisabled || isOnly}
          aria-label={t("template.removeTopic", { number })}
          onClick={onRemove}
        >
          <Trash2 className="size-4" />
        </Button>
      </div>
      <details>
        <summary className="cursor-pointer text-sm underline underline-offset-4">
          {t("template.expectations")}
        </summary>
        <div className="mt-3 space-y-3">
          {TEXTS.map(({ field, label }) => (
            <div key={field} className="space-y-2">
              <Label htmlFor={getFieldId(field)}>{t(label)}</Label>
              <Textarea
                id={getFieldId(field)}
                maxLength={1000}
                value={topic[field]}
                onChange={(event) => onChange({ [field]: event.target.value })}
              />
            </div>
          ))}
          <p className="text-sm text-muted-foreground">{t("template.linesHint")}</p>
          {LISTS.map(({ field, label }) => (
            <div key={field} className="space-y-2">
              <Label htmlFor={getFieldId(field)}>{t(label)}</Label>
              <Textarea
                id={getFieldId(field)}
                value={(topic[field] ?? []).join("\n")}
                onChange={(event) => onChange({ [field]: event.target.value.split("\n") })}
              />
            </div>
          ))}
        </div>
      </details>
    </div>
  );
}
