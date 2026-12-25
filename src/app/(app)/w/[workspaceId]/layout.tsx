"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/states";
import { buttonVariants } from "@/components/ui/button";
import { HOME_PATH } from "@/lib/auth/redirect";
import { useI18n } from "@/lib/i18n/provider";
import { WorkspaceProvider } from "@/lib/workspace/provider";
import { useWorkspaces } from "@/lib/workspace/queries";

export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const { t } = useI18n();
  const { data, isPending, error, refetch } = useWorkspaces();

  if (isPending) return <LoadingState />;
  if (!data) return <ErrorState error={error} onRetry={() => void refetch()} />;

  const workspace = data.find(({ id }) => id === workspaceId);
  if (!workspace) {
    return (
      <EmptyState
        title={t("workspace.notFoundTitle")}
        description={t("workspace.notFoundBody")}
        action={
          <Link href={HOME_PATH} className={buttonVariants()}>
            {t("workspace.openPersonal")}
          </Link>
        }
      />
    );
  }

  return (
    <WorkspaceProvider key={workspace.id} workspace={workspace}>
      {children}
    </WorkspaceProvider>
  );
}
