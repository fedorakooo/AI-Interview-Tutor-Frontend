"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";
import { errorMessage } from "@/lib/utils/error-message";
import { useWorkspace } from "@/lib/workspace/provider";
import { useDeleteInterview } from "@/lib/workspace/queries";

/** Only for a personal workspace: an organization keeps the interviews for its own term. */
export function DeleteInterview({ sessionId }: { sessionId: string }) {
  const { t } = useI18n();
  const { workspace, paths } = useWorkspace();
  const router = useRouter();
  const remove = useDeleteInterview(sessionId);
  const [isOpen, setIsOpen] = useState(false);
  if (workspace.kind !== "personal") return null;

  return (
    <>
      <Button
        variant="outline"
        onClick={() => {
          remove.reset();
          setIsOpen(true);
        }}
      >
        {t("report.delete")}
      </Button>
      <ConfirmDialog
        open={isOpen}
        title={t("report.deleteTitle")}
        description={t("report.deleteBody")}
        action={t("report.delete")}
        error={remove.isError ? errorMessage(remove.error, t) : null}
        isPending={remove.isPending || remove.isSuccess}
        onConfirm={() =>
          remove.mutate(undefined, {
            onSuccess: () => router.replace(paths.interviews),
          })
        }
        onClose={() => setIsOpen(false)}
      />
    </>
  );
}
