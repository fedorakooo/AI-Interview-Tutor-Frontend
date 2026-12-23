import type { QueryClient } from "@tanstack/react-query";
import { queryKeys, WORKSPACE_SCOPE } from "@/lib/query-keys";
import type { Workspace } from "@/lib/workspace/permissions";

/** Put a new or changed workspace into the list at once, so that its pages open without another request. */
export async function rememberWorkspace(
  queryClient: QueryClient,
  workspace: Workspace,
): Promise<void> {
  // An answer that is on its way does not know about the change.
  await queryClient.cancelQueries({ queryKey: queryKeys.workspaces });
  queryClient.setQueryData<Workspace[]>(queryKeys.workspaces, (known = []) =>
    known.some(({ id }) => id === workspace.id)
      ? known.map((item) => (item.id === workspace.id ? workspace : item))
      : [...known, workspace],
  );
  void queryClient.invalidateQueries({ queryKey: queryKeys.workspaces });
}

/** Forget the data of every workspace except the given one. Requests that still run are dropped with it. */
export function clearOtherWorkspaces(queryClient: QueryClient, workspaceId: string): void {
  queryClient.removeQueries({
    predicate: ({ queryKey }) => queryKey[0] === WORKSPACE_SCOPE && queryKey[1] !== workspaceId,
  });
  // The answers of finished commands stay in a cache of their own.
  const mutations = queryClient.getMutationCache();
  mutations
    .getAll()
    .filter(({ state }) => state.status !== "pending")
    .forEach((mutation) => mutations.remove(mutation));
}
