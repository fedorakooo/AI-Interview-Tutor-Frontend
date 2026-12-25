"use client";

import { useId } from "react";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  INTERVIEW_LANGUAGES,
  LEVELS,
  type InterviewLanguage,
  type InterviewLevel,
} from "@/lib/api/interviews";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import { useI18n } from "@/lib/i18n/provider";

function InlineChoice<Value extends string>({
  title,
  options,
  value,
  disabled = [],
  isDisabled,
  onChange,
}: {
  title: TranslationKey;
  options: { value: Value; label: TranslationKey }[];
  value: Value;
  disabled?: Value[];
  isDisabled?: boolean;
  onChange: (value: Value) => void;
}) {
  const { t } = useI18n();
  const id = useId();
  return (
    <div className="space-y-2">
      <p id={id} className="font-medium">
        {t(title)}
      </p>
      <RadioGroup
        aria-labelledby={id}
        className="flex flex-wrap gap-2"
        value={value}
        disabled={isDisabled}
        onValueChange={(next) => onChange(next as Value)}
      >
        {options.map((option) => (
          <Label
            key={option.value}
            className="flex items-center gap-2 rounded-lg border px-3 py-2 font-normal"
          >
            <RadioGroupItem value={option.value} disabled={disabled.includes(option.value)} />
            {t(option.label)}
          </Label>
        ))}
      </RadioGroup>
    </div>
  );
}

export type SetupOptionsValue = { level: InterviewLevel; language: InterviewLanguage };

export function SetupOptions({
  value,
  levels = LEVELS,
  isDisabled,
  languageLabel = "setup.language",
  onChange,
}: {
  value: SetupOptionsValue;
  /** The levels that the chosen template has. */
  levels?: InterviewLevel[];
  isDisabled?: boolean;
  languageLabel?: TranslationKey;
  onChange: (value: SetupOptionsValue) => void;
}) {
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <InlineChoice
        title={languageLabel}
        options={INTERVIEW_LANGUAGES.map((code) => ({ value: code, label: `language.${code}` }))}
        value={value.language}
        isDisabled={isDisabled}
        onChange={(language) => onChange({ ...value, language })}
      />
      <InlineChoice
        title="setup.level"
        options={LEVELS.map((level) => ({ value: level, label: `level.${level}` }))}
        value={value.level}
        isDisabled={isDisabled}
        disabled={LEVELS.filter((level) => !levels.includes(level))}
        onChange={(level) => onChange({ ...value, level })}
      />
    </div>
  );
}
