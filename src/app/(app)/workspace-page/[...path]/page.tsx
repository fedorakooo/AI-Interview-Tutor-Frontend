import { notFound, redirect } from "next/navigation";
import { workspacePaths } from "@/lib/workspace/paths";

type Props = {
  params: Promise<{ path: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** For the links of emails, which carry the workspace in the query: /workspace-page/members?workspace_id=… */
export default async function WorkspacePageRedirect({ params, searchParams }: Props) {
  const { path } = await params;
  const { workspace_id: workspaceId, ...rest } = await searchParams;
  if (typeof workspaceId !== "string" || !workspaceId) notFound();

  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(rest)) {
    if (typeof value === "string") query.set(name, value);
  }
  const address = `${workspacePaths(workspaceId).home}/${path.join("/")}`;
  redirect(query.size > 0 ? `${address}?${query}` : address);
}
