"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "@/components/common/states";
import { CvStatusBadge } from "@/components/cv/cv-status";
import { CvUpload } from "@/components/cv/cv-upload";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Cv } from "@/lib/api/workspaces";
import { isTranslationKey } from "@/lib/i18n/dictionaries";
import { formatDate } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/provider";
import { errorMessage } from "@/lib/utils/error-message";
import { useCvs, useDeleteCv } from "@/lib/workspace/queries";

export function CvsScreen() {
  const { t, locale } = useI18n();
  const { data, isPending, error, refetch } = useCvs();
  const remove = useDeleteCv();
  const [selected, setSelected] = useState<Cv | null>(null);

  const failureText = (cv: Cv) => {
    const key = `error.${cv.error_code}`;
    return t(isTranslationKey(key) ? key : "cv.failed");
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title={t("nav.cvs")} description={t("cv.description")} />
      <CvUpload />

      {isPending ? (
        <LoadingState />
      ) : !data ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : data.length === 0 ? (
        <EmptyState title={t("cv.emptyTitle")} description={t("cv.emptyBody")} />
      ) : (
        <ul className="divide-y rounded-xl border">
          {data.map((cv) => (
            <li key={cv.id} className="flex flex-wrap items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{cv.original_filename ?? t("cv.unnamed")}</p>
                <p className="text-sm text-muted-foreground">{formatDate(cv.created_at, locale)}</p>
                {cv.status === "failed" && (
                  <p className="text-sm text-destructive">{failureText(cv)}</p>
                )}
              </div>
              <CvStatusBadge status={cv.status} />
              <Button
                variant="ghost"
                size="icon"
                aria-label={t("cv.deleteOne", { name: cv.original_filename ?? t("cv.unnamed") })}
                onClick={() => {
                  remove.reset();
                  setSelected(cv);
                }}
              >
                <Trash2 className="size-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={selected !== null} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("cv.deleteTitle")}</DialogTitle>
            <DialogDescription>{t("cv.deleteBody")}</DialogDescription>
          </DialogHeader>
          {remove.isError && (
            <p role="alert" className="text-sm text-destructive">
              {errorMessage(remove.error, t)}
            </p>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelected(null)}>
              {t("common.cancel")}
            </Button>
            <Button
              variant="destructive"
              disabled={remove.isPending}
              onClick={() =>
                selected && remove.mutate(selected.id, { onSuccess: () => setSelected(null) })
              }
            >
              {t("cv.delete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
