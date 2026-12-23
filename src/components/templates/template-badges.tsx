"use client";

import { Badge } from "@/components/ui/badge";
import type { Template } from "@/lib/api/templates";
import { useI18n } from "@/lib/i18n/provider";

export function TemplateBadges({ template }: { template: Template }) {
  const { t } = useI18n();
  const { status, version, has_draft: hasDraft } = template;
  return (
    <span className="flex flex-wrap gap-2">
      <Badge variant={status === "published" ? "default" : "outline"}>
        {t(`template.status.${status}`)}
      </Badge>
      {version !== null && (
        <Badge variant="outline">{t("template.version", { number: version })}</Badge>
      )}
      {status === "published" && hasDraft && (
        <Badge variant="secondary">{t("template.unpublished")}</Badge>
      )}
    </span>
  );
}
