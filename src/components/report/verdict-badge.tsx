"use client";

import { Badge } from "@/components/ui/badge";
import type { Verdict } from "@/lib/api/interviews";
import { useI18n } from "@/lib/i18n/provider";

const VARIANTS = {
  strong: "default",
  adequate: "secondary",
  weak: "destructive",
  not_assessed: "outline",
} as const;

export function VerdictBadge({ verdict }: { verdict: Verdict }) {
  const { t } = useI18n();
  return <Badge variant={VARIANTS[verdict]}>{t(`verdict.${verdict}`)}</Badge>;
}
