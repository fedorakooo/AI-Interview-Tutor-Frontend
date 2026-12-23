import { QueryClient } from "@tanstack/react-query";
import { expect, it } from "vitest";
import { queryKeys } from "@/lib/query-keys";
import type { Workspace } from "@/lib/workspace/permissions";
import { clearOtherWorkspaces, rememberWorkspace } from "./cache";

it("forgets the data of the other workspaces and keeps the rest", async () => {
  const client = new QueryClient();
  client.setQueryData(queryKeys.workspace.cvs("old"), ["cv"]);
  client.setQueryData(queryKeys.workspace.report("old", "session"), { score: 80 });
  client.setQueryData(queryKeys.workspace.cvs("new"), ["other cv"]);
  client.setQueryData(queryKeys.workspaces, ["old", "new"]);
  await client
    .getMutationCache()
    .build(client, { mutationFn: async () => "draft" })
    .execute(undefined);

  clearOtherWorkspaces(client, "new");

  expect(client.getQueryData(queryKeys.workspace.cvs("old"))).toBeUndefined();
  expect(client.getQueryData(queryKeys.workspace.report("old", "session"))).toBeUndefined();
  expect(client.getQueryData(queryKeys.workspace.cvs("new"))).toEqual(["other cv"]);
  expect(client.getQueryData(queryKeys.workspaces)).toEqual(["old", "new"]);
  expect(client.getMutationCache().getAll()).toHaveLength(0);
});

it("adds a new workspace to the list and replaces a known one", async () => {
  const client = new QueryClient();
  const personal = { id: "personal", name: "Personal" } as Workspace;
  const team = { id: "team", name: "Team" } as Workspace;
  client.setQueryData(queryKeys.workspaces, [personal]);

  await rememberWorkspace(client, team);
  expect(client.getQueryData(queryKeys.workspaces)).toEqual([personal, team]);

  const renamed = { ...team, name: "New name" };
  await rememberWorkspace(client, renamed);
  expect(client.getQueryData(queryKeys.workspaces)).toEqual([personal, renamed]);
});
