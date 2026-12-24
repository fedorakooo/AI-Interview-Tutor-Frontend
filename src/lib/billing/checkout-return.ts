import type { Entitlements } from "@/lib/api/workspaces";

const STORAGE_KEY = "ait_checkout";

/**
 * What this tab left the site for. The payment provider always returns to one address that names no workspace, so the
 * way back is remembered here. It gives no rights: only the Backend knows whether something was paid.
 */
export type CheckoutReturn = {
  workspaceId: string;
  kind: "plan" | "pack" | "portal";
  /** The moments of the purchases that were known before, to notice a new pack. */
  knownPacks: string[];
};

function isCheckoutReturn(value: unknown): value is CheckoutReturn {
  if (!value || typeof value !== "object") return false;
  const { workspaceId, kind, knownPacks } = value as Record<string, unknown>;
  return (
    typeof workspaceId === "string" &&
    ["plan", "pack", "portal"].includes(String(kind)) &&
    Array.isArray(knownPacks)
  );
}

export const checkoutReturn = {
  save(value: CheckoutReturn): void {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    } catch {
      // Without the storage the person comes back to the personal workspace.
    }
  },

  read(): CheckoutReturn | null {
    try {
      const value: unknown = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "null");
      return isCheckoutReturn(value) ? value : null;
    } catch {
      return null;
    }
  },
};

/** Whether the entitlements already show the purchase. Only the Backend writes them, after the provider confirms. */
export function isPurchaseVisible(
  purchase: CheckoutReturn | null,
  { payment, packs }: Entitlements,
): boolean {
  if (purchase?.kind === "pack") {
    return packs.some(({ purchased_at: moment }) => !purchase.knownPacks.includes(moment));
  }
  return purchase?.kind === "plan" && payment?.status === "active";
}

export type PaymentResult = "success" | "cancelled";

export function readPaymentResult(value: unknown): PaymentResult | null {
  return value === "success" || value === "cancelled" ? value : null;
}
