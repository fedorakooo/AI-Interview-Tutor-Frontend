"use client";

import { Badge } from "@/components/ui/badge";
import type { Cv } from "@/lib/api/workspaces";
import { useI18n } from "@/lib/i18n/provider";

export function CvStatusBadge({ status }: { status: Cv["status"] }) {
  const { t } = useI18n();
  const variant = { completed: "secondary", pending: "outline", failed: "destructive" } as const;
  return <Badge variant={variant[status]}>{t(`cv.status.${status}`)}</Badge>;
}
