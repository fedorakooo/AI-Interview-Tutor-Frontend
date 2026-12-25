import { PlanScreen } from "@/components/billing/plan-screen";
import { readPaymentResult } from "@/lib/billing/checkout-return";

type Props = { searchParams: Promise<{ payment?: string | string[] }> };

export default async function PlanPage({ searchParams }: Props) {
  const { payment } = await searchParams;
  return <PlanScreen paymentResult={readPaymentResult(payment)} />;
}
