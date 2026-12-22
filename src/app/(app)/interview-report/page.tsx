import { redirect } from "next/navigation";
import { HOME_PATH } from "@/lib/auth/redirect";
import { workspacePaths } from "@/lib/workspace/paths";

type Props = {
  searchParams: Promise<{ workspace_id?: string | string[]; session_id?: string | string[] }>;
};

/** The address in the email about a ready report. */
export default async function InterviewReportPage({ searchParams }: Props) {
  const { workspace_id: workspaceId, session_id: sessionId } = await searchParams;
  if (typeof workspaceId !== "string" || typeof sessionId !== "string") redirect(HOME_PATH);
  redirect(workspacePaths(workspaceId).report(sessionId));
}
