import { ReportScreen } from "@/components/report/report-screen";

type Props = { params: Promise<{ sessionId: string }> };

export default async function ReportPage({ params }: Props) {
  const { sessionId } = await params;
  return <ReportScreen sessionId={sessionId} />;
}
