import { Invitation } from "@/components/workspace/invitation";

type Props = { searchParams: Promise<{ token?: string | string[] }> };

export default async function WorkspaceInvitationPage({ searchParams }: Props) {
  const { token } = await searchParams;
  return <Invitation token={typeof token === "string" ? token : undefined} />;
}
