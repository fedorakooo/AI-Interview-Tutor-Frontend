import { TranscriptScreen } from "@/components/report/transcript-screen";

type Props = { params: Promise<{ sessionId: string }> };

export default async function TranscriptPage({ params }: Props) {
  const { sessionId } = await params;
  return <TranscriptScreen sessionId={sessionId} />;
}
