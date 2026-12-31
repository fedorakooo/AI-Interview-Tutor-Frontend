"use client";

import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { AppError } from "@/lib/api/client";
import type { CoreSchemas } from "@/lib/api/core";
import { workspacesApi, type AssignableRole } from "@/lib/api/workspaces";
import { HOME_PATH } from "@/lib/auth/redirect";
import { queryKeys } from "@/lib/query-keys";
import { rememberWorkspace } from "./cache";
import { workspacePaths } from "./paths";
import { useWorkspace } from "./provider";

const keys = queryKeys.workspace;

/** The role can change while a page is open. After such a refusal the page asks for the current one. */
export function useRefreshLostAccess() {
  const queryClient = useQueryClient();
  return useCallback(
    (error: unknown) => {
      if (error instanceof AppError && (error.status === 403 || error.status === 404)) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.workspaces });
      }
    },
    [queryClient],
  );
}

/** Members and invitations take seats, so the three always change together. */
function invalidatePeople(queryClient: QueryClient, workspaceId: string): Promise<void[]> {
  return Promise.all(
    [keys.members(workspaceId), keys.invitations(workspaceId), keys.entitlements(workspaceId)].map(
      (queryKey) => queryClient.invalidateQueries({ queryKey }),
    ),
  );
}

function usePeopleMutation<Variables, Result>(mutationFn: (input: Variables) => Promise<Result>) {
  const { workspace } = useWorkspace();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onError: useRefreshLostAccess(),
    onSettled: () => invalidatePeople(queryClient, workspace.id),
  });
}

export function useCreateOrganization() {
  const router = useRouter();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: workspacesApi.create,
    onSuccess: async (workspace) => {
      await rememberWorkspace(queryClient, workspace);
      router.push(workspacePaths(workspace.id).home);
    },
  });
}

export function useAcceptInvitation() {
  const router = useRouter();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: workspacesApi.acceptInvitation,
    onSuccess: async (workspace) => {
      await rememberWorkspace(queryClient, workspace);
      router.replace(workspacePaths(workspace.id).home);
    },
  });
}

export function useMembers() {
  const { workspace, permissions } = useWorkspace();
  return useQuery({
    queryKey: keys.members(workspace.id),
    queryFn: () => workspacesApi.listMembers(workspace.id),
    enabled: permissions.canManageMembers,
    staleTime: 0,
  });
}

export function useInvitations() {
  const { workspace, permissions } = useWorkspace();
  return useQuery({
    queryKey: keys.invitations(workspace.id),
    queryFn: () => workspacesApi.listInvitations(workspace.id),
    enabled: permissions.canManageMembers,
    staleTime: 0,
  });
}

export function useInvite() {
  const { workspace } = useWorkspace();
  return usePeopleMutation((body: CoreSchemas["InvitationCreateRequest"]) =>
    workspacesApi.invite(workspace.id, body),
  );
}

export function useCancelInvitation() {
  const { workspace } = useWorkspace();
  return usePeopleMutation((invitationId: string) =>
    workspacesApi.cancelInvitation(workspace.id, invitationId),
  );
}

export function useChangeRole() {
  const { workspace } = useWorkspace();
  return usePeopleMutation(({ userId, role }: { userId: string; role: AssignableRole }) =>
    workspacesApi.changeRole(workspace.id, userId, role),
  );
}

export function useRemoveMember() {
  const { workspace } = useWorkspace();
  return usePeopleMutation((userId: string) => workspacesApi.removeMember(workspace.id, userId));
}

export function useUpdateOrganization() {
  const { workspace } = useWorkspace();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CoreSchemas["WorkspaceUpdateRequest"]) =>
      workspacesApi.update(workspace.id, body),
    onSuccess: (updated) => rememberWorkspace(queryClient, updated),
    onError: useRefreshLostAccess(),
  });
}

export function useTransferOwnership() {
  const { workspace } = useWorkspace();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => workspacesApi.transferOwnership(workspace.id, userId),
    onSuccess: async (updated) => {
      await rememberWorkspace(queryClient, updated);
      await invalidatePeople(queryClient, workspace.id);
    },
    onError: useRefreshLostAccess(),
  });
}

export function useCloseOrganization() {
  const { workspace } = useWorkspace();
  const router = useRouter();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => workspacesApi.close(workspace.id),
    onSuccess: () => {
      router.replace(HOME_PATH);
      void queryClient.invalidateQueries({ queryKey: queryKeys.workspaces });
    },
    onError: useRefreshLostAccess(),
  });
}
