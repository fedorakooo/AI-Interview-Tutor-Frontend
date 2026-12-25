import { redirect } from "next/navigation";
import { PlanRedirect } from "@/components/workspace/home-redirect";
import { readPaymentResult } from "@/lib/billing/checkout-return";
import { workspacePaths } from "@/lib/workspace/paths";

type Query = "workspace_id" | "payment";
type Props = { searchParams: Promise<Partial<Record<Query, string | string[]>>> };

/** The address in the emails about a plan, and the one where the payment provider sends the person back. */
export default async function WorkspacePlanPage({ searchParams }: Props) {
  const { workspace_id: workspaceId, payment } = await searchParams;
  const result = readPaymentResult(payment);
  if (typeof workspaceId === "string") redirect(workspacePaths(workspaceId).planAfter(result));
  return <PlanRedirect paymentResult={result} />;
}
