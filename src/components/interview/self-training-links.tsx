"use client";

import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { HOME_PATH } from "@/lib/auth/redirect";
import { useI18n } from "@/lib/i18n/provider";
import { useWorkspace } from "@/lib/workspace/provider";

/** The ways on from an organization where nobody trains alone. */
export function SelfTrainingLinks() {
  const { t } = useI18n();
  const { paths, permissions } = useWorkspace();
  return (
    <div className="flex flex-wrap justify-center gap-2">
      <Link href={HOME_PATH} className={buttonVariants()}>
        {t("workspace.openPersonal")}
      </Link>
      {permissions.canManageSettings && (
        <Link href={paths.settings} className={buttonVariants({ variant: "outline" })}>
          {t("setup.openSettings")}
        </Link>
      )}
    </div>
  );
}
