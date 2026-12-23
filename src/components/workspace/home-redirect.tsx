"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/states";
import { useI18n } from "@/lib/i18n/provider";
import { workspacePaths } from "@/lib/workspace/paths";
import { findHomeWorkspace } from "@/lib/workspace/permissions";
import { useWorkspaces } from "@/lib/workspace/queries";

/** Opens a section of the personal workspace for the addresses that name no workspace. */
export function HomeRedirect({ section }: { section: "home" | "plan" }) {
  const router = useRouter();
  const { t } = useI18n();
  const { data, isError, error, refetch } = useWorkspaces();
  const home = data && findHomeWorkspace(data);

  useEffect(() => {
    if (home) router.replace(workspacePaths(home.id)[section]);
  }, [home, router, section]);

  if (isError) return <ErrorState error={error} onRetry={() => void refetch()} />;
  if (data && !home) {
    return <EmptyState title={t("workspace.noneTitle")} description={t("workspace.noneBody")} />;
  }
  return <LoadingState />;
}
