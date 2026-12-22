import { QueryClient } from "@tanstack/react-query";
import { expect, it } from "vitest";
import { queryKeys } from "@/lib/query-keys";
import { clearOtherWorkspaces } from "./cache";

it("forgets the data of the other workspaces and keeps the rest", async () => {
  const client = new QueryClient();
  client.setQueryData(queryKeys.workspace.cvs("old"), ["cv"]);
  client.setQueryData(queryKeys.workspace.report("old", "session"), { score: 80 });
  client.setQueryData(queryKeys.workspace.cvs("new"), ["other cv"]);
  client.setQueryData(queryKeys.workspaces, ["old", "new"]);
  await client.getMutationCache().build(client, { mutationFn: async () => "draft" }).execute(undefined);

  clearOtherWorkspaces(client, "new");

  expect(client.getQueryData(queryKeys.workspace.cvs("old"))).toBeUndefined();
  expect(client.getQueryData(queryKeys.workspace.report("old", "session"))).toBeUndefined();
  expect(client.getQueryData(queryKeys.workspace.cvs("new"))).toEqual(["other cv"]);
  expect(client.getQueryData(queryKeys.workspaces)).toEqual(["old", "new"]);
  expect(client.getMutationCache().getAll()).toHaveLength(0);
});
