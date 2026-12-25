"use client";

import { useId } from "react";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { DURATIONS, type TemplateDuration } from "@/lib/api/templates";
import { useI18n } from "@/lib/i18n/provider";

type Props =
  | {
      value: TemplateDuration;
      canBeProposed?: false;
      disabled?: boolean;
      onChange: (value: TemplateDuration) => void;
    }
  | {
      /** Empty when the model proposes the duration. */
      value: TemplateDuration | null;
      canBeProposed: true;
      disabled?: boolean;
      onChange: (value: TemplateDuration | null) => void;
    };

export function DurationSelect(props: Props) {
  const { t } = useI18n();
  const id = useId();
  const options = props.canBeProposed ? [null, ...DURATIONS] : DURATIONS;

  return (
    <div className="space-y-2">
      <p id={id} className="font-medium">
        {t("template.duration")}
      </p>
      <RadioGroup
        aria-labelledby={id}
        className="flex flex-wrap gap-2"
        value={props.value ?? 0}
        disabled={props.disabled}
        onValueChange={(next) => {
          const minutes = DURATIONS.find((item) => item === next);
          if (minutes) props.onChange(minutes);
          else if (props.canBeProposed) props.onChange(null);
        }}
      >
        {options.map((minutes) => (
          <Label
            key={minutes ?? 0}
            className="flex items-center gap-2 rounded-lg border px-3 py-2 font-normal"
          >
            <RadioGroupItem value={minutes ?? 0} />
            {minutes ? t("setup.minutes", { minutes }) : t("template.durationAuto")}
          </Label>
        ))}
      </RadioGroup>
    </div>
  );
}
