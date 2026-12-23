"use client";

import Link from "next/link";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { AppError } from "@/lib/api/client";
import { formatDateTime } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/provider";
import { errorMessage } from "@/lib/utils/error-message";
import { useWorkspace } from "@/lib/workspace/provider";

export function SetupError({ error }: { error: unknown }) {
  const { t, locale } = useI18n();
  const { paths } = useWorkspace();
  const details = error instanceof AppError ? error.details : {};
  const { active_session_id: activeId, available_at: availableAt } = details;

  return (
    <Alert variant="destructive">
      <AlertDescription className="space-y-3">
        <p>{errorMessage(error, t)}</p>
        {typeof availableAt === "string" && (
          <p>{t("setup.availableAt", { date: formatDateTime(availableAt, locale) })}</p>
        )}
        {typeof activeId === "string" && (
          <Link
            href={paths.interview(activeId)}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            {t("setup.openActive")}
          </Link>
        )}
      </AlertDescription>
    </Alert>
  );
}
