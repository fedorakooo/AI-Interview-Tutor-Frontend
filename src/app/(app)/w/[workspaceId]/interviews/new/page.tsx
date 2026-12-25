import { SetupScreen } from "@/components/interview/setup-screen";
import { readSetupRequest } from "@/lib/interview/setup-request";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function NewInterviewPage({ searchParams }: Props) {
  return <SetupScreen request={readSetupRequest(await searchParams)} />;
}
