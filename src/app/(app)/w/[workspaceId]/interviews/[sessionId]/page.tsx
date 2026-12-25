import { InterviewScreen } from "@/components/interview/interview-screen";

type Props = { params: Promise<{ sessionId: string }> };

export default async function InterviewPage({ params }: Props) {
  const { sessionId } = await params;
  return <InterviewScreen sessionId={sessionId} />;
}
