"use client";

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { userApi } from "@/lib/api/user";
import { useI18n } from "@/lib/i18n/provider";
import { errorMessage } from "@/lib/utils/error-message";

export function DeleteAccount({ onDeleted }: { onDeleted: () => void }) {
  const { t } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const remove = useMutation({ mutationFn: userApi.deleteMe, onSuccess: onDeleted });

  return (
    <section
      aria-labelledby="danger-zone"
      className="space-y-3 rounded-lg border border-destructive/30 p-4"
    >
      <h2 id="danger-zone" className="font-medium text-destructive">
        {t("profile.dangerTitle")}
      </h2>
      <p className="text-sm text-muted-foreground">{t("profile.dangerBody")}</p>
      <Button variant="destructive" onClick={() => setIsOpen(true)}>
        {t("profile.delete")}
      </Button>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("profile.deleteTitle")}</DialogTitle>
            <DialogDescription>{t("profile.deleteBody")}</DialogDescription>
          </DialogHeader>
          {remove.isError && (
            <p role="alert" className="text-sm text-destructive">
              {errorMessage(remove.error, t)}
            </p>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button
              variant="destructive"
              disabled={remove.isPending}
              onClick={() => remove.mutate()}
            >
              {t("profile.delete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
