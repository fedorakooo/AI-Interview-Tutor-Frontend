"use client";

import { useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useMemo, type ReactNode } from "react";
import { clearOtherWorkspaces } from "@/lib/workspace/cache";
import { workspacePaths } from "@/lib/workspace/paths";
import { getWorkspacePermissions, type Workspace } from "@/lib/workspace/permissions";

type WorkspaceContextValue = {
  workspace: Workspace;
  paths: ReturnType<typeof workspacePaths>;
  permissions: ReturnType<typeof getWorkspacePermissions>;
};

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

/** The workspace comes from the address of the page, so two tabs can show two workspaces. */
export function WorkspaceProvider({
  workspace,
  children,
}: {
  workspace: Workspace;
  children: ReactNode;
}) {
  const queryClient = useQueryClient();

  useEffect(() => {
    clearOtherWorkspaces(queryClient, workspace.id);
  }, [queryClient, workspace.id]);

  const value = useMemo(
    () => ({
      workspace,
      paths: workspacePaths(workspace.id),
      permissions: getWorkspacePermissions(workspace),
    }),
    [workspace],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceContextValue {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error("useWorkspace must be used within WorkspaceProvider");
  return value;
}
