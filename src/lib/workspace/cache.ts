import type { QueryClient } from "@tanstack/react-query";
import { WORKSPACE_SCOPE } from "@/lib/query-keys";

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
