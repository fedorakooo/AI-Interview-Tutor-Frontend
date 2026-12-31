"use client";

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Button } from "@/components/ui/button";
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

      <ConfirmDialog
        open={isOpen}
        title={t("profile.deleteTitle")}
        description={t("profile.deleteBody")}
        action={t("profile.delete")}
        error={remove.isError ? errorMessage(remove.error, t) : null}
        isPending={remove.isPending}
        onConfirm={() => remove.mutate()}
        onClose={() => setIsOpen(false)}
      />
    </section>
  );
}
