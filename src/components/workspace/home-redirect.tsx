"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/states";
import { checkoutReturn, type PaymentResult } from "@/lib/billing/checkout-return";
import { useI18n } from "@/lib/i18n/provider";
import { workspacePaths } from "@/lib/workspace/paths";
import { findHomeWorkspace, type Workspace } from "@/lib/workspace/permissions";
import { useWorkspaces } from "@/lib/workspace/queries";

/** Opens the personal workspace for the addresses that name no workspace. */
export function HomeRedirect() {
  return <WorkspaceRedirect find={findHomeWorkspace} toPath={homePath} />;
}

/** Opens the plan of the workspace that this tab was paying for, or of the personal one. */
export function PlanRedirect({ paymentResult }: { paymentResult: PaymentResult | null }) {
  return (
    <WorkspaceRedirect
      find={findPaidWorkspace}
      toPath={(id) => workspacePaths(id).planAfter(paymentResult)}
    />
  );
}

const homePath = (workspaceId: string) => workspacePaths(workspaceId).home;

function findPaidWorkspace(workspaces: Workspace[]): Workspace | undefined {
  const paidId = checkoutReturn.read()?.workspaceId;
  return workspaces.find(({ id }) => id === paidId) ?? findHomeWorkspace(workspaces);
}

function WorkspaceRedirect({
  find,
  toPath,
}: {
  find: (workspaces: Workspace[]) => Workspace | undefined;
  toPath: (workspaceId: string) => string;
}) {
  const router = useRouter();
  const { t } = useI18n();
  const { data, isError, error, refetch } = useWorkspaces();
  const found = data && find(data);
  const path = found && toPath(found.id);

  useEffect(() => {
    if (path) router.replace(path);
  }, [path, router]);

  if (isError) return <ErrorState error={error} onRetry={() => void refetch()} />;
  if (data && !found) {
    return <EmptyState title={t("workspace.noneTitle")} description={t("workspace.noneBody")} />;
  }
  return <LoadingState />;
}
