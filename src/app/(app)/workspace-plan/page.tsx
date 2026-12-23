import { redirect } from "next/navigation";
import { HomeRedirect } from "@/components/workspace/home-redirect";
import { workspacePaths } from "@/lib/workspace/paths";

type Props = { searchParams: Promise<{ workspace_id?: string | string[] }> };

/** The address in the emails about a plan. */
export default async function WorkspacePlanPage({ searchParams }: Props) {
  const { workspace_id: workspaceId } = await searchParams;
  if (typeof workspaceId === "string") redirect(workspacePaths(workspaceId).plan);
  return <HomeRedirect section="plan" />;
}
