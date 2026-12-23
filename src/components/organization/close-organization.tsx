"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n/provider";
import { errorMessage } from "@/lib/utils/error-message";
import { useCloseOrganization } from "@/lib/workspace/organization";
import { useWorkspace } from "@/lib/workspace/provider";

export function CloseOrganization() {
  const { t } = useI18n();
  const { workspace } = useWorkspace();
  const close = useCloseOrganization();
  const [isOpen, setIsOpen] = useState(false);
  const [typedName, setTypedName] = useState("");

  return (
    <section
      aria-labelledby="close-organization"
      className="space-y-3 rounded-lg border border-destructive/30 p-4"
    >
      <h2 id="close-organization" className="font-medium text-destructive">
        {t("organization.closeTitle")}
      </h2>
      <p className="text-sm text-muted-foreground">{t("organization.closeNow")}</p>
      <p className="text-sm text-muted-foreground">{t("organization.closeLater")}</p>
      <Button
        variant="destructive"
        onClick={() => {
          close.reset();
          setTypedName("");
          setIsOpen(true);
        }}
      >
        {t("organization.close")}
      </Button>
      <ConfirmDialog
        open={isOpen}
        title={t("organization.closeConfirm", { name: workspace.name })}
        description={t("organization.closeWarning")}
        action={t("organization.close")}
        error={close.isError ? errorMessage(close.error, t) : null}
        isPending={close.isPending || close.isSuccess}
        isDisabled={typedName.trim() !== workspace.name.trim()}
        onClose={() => setIsOpen(false)}
        onConfirm={() => close.mutate()}
      >
        <div className="space-y-2">
          <Label htmlFor="close-name">
            {t("organization.closeType", { name: workspace.name })}
          </Label>
          <Input
            id="close-name"
            autoComplete="off"
            value={typedName}
            onChange={(event) => setTypedName(event.target.value)}
          />
        </div>
      </ConfirmDialog>
    </section>
  );
}
