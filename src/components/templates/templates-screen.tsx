"use client";

import Link from "next/link";
import { useState } from "react";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "@/components/common/states";
import { TemplateBadges } from "@/components/templates/template-badges";
import { buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n/provider";
import { useTemplates } from "@/lib/templates/queries";
import { useWorkspace } from "@/lib/workspace/provider";
import { useCatalogue } from "@/lib/workspace/queries";

export function TemplatesScreen() {
  const { t } = useI18n();
  const { paths, permissions } = useWorkspace();
  if (!permissions.canManageTemplates) {
    return <EmptyState title={t("organization.managersOnly")} />;
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <PageHeader
        title={t("nav.templates")}
        description={t("template.description")}
        action={
          <Link href={paths.newTemplate} className={buttonVariants({ size: "lg" })}>
            {t("template.new")}
          </Link>
        }
      />
      <OwnTemplates />
      <SystemTemplates />
    </div>
  );
}

function OwnTemplates() {
  const { t } = useI18n();
  const { paths } = useWorkspace();
  const [withArchive, setWithArchive] = useState(false);
  const { data, error, isPending, refetch } = useTemplates(withArchive);

  return (
    <section aria-labelledby="own-templates" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="own-templates" className="text-xl font-semibold">
          {t("template.own")}
        </h2>
        <Label className="flex items-center gap-2 font-normal">
          <Checkbox checked={withArchive} onCheckedChange={setWithArchive} />
          {t("template.showArchive")}
        </Label>
      </div>
      {isPending ? (
        <LoadingState />
      ) : !data ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : data.length === 0 ? (
        <EmptyState title={t("template.emptyTitle")} description={t("template.emptyBody")} />
      ) : (
        <ul className="divide-y overflow-hidden rounded-xl border">
          {data.map((template) => (
            <li key={template.id}>
              <Link
                href={paths.template(template.id)}
                className="flex flex-wrap items-center gap-3 p-4 hover:bg-muted/50"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{template.title}</span>
                  <span className="block text-sm text-muted-foreground">
                    {t(`level.${template.level}`)} · {t(`language.${template.language}`)} ·{" "}
                    {t("setup.minutes", { minutes: template.duration_minutes })}
                  </span>
                </span>
                <TemplateBadges template={template} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function SystemTemplates() {
  const { t, locale } = useI18n();
  const { data, error, isPending, refetch } = useCatalogue(locale);

  return (
    <section aria-labelledby="system-templates" className="space-y-3">
      <h2 id="system-templates" className="text-xl font-semibold">
        {t("template.system")}
      </h2>
      <p className="text-sm text-muted-foreground">{t("template.systemBody")}</p>
      {isPending ? (
        <LoadingState />
      ) : !data ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : data.length === 0 ? (
        <EmptyState title={t("setup.catalogueEmpty")} />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {data.map((template) => (
            <li key={template.id} className="space-y-1 rounded-xl border p-4">
              <h3 className="font-medium">{template.title}</h3>
              <p className="text-sm text-muted-foreground">{template.description}</p>
              <p className="text-sm text-muted-foreground">
                {t("setup.minutes", { minutes: template.duration_minutes })} ·{" "}
                {template.topics.map(({ skill, weight }) => `${skill} ${weight}%`).join(", ")}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
