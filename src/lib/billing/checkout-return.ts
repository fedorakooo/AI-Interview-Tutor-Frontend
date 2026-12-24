import type { Entitlements } from "@/lib/api/workspaces";

const STORAGE_KEY = "ait_checkout";

/**
 * What this tab left the site for. The address of the return names the workspace, and it wins over this. Here is only
 * what the address does not say: what was bought. It gives no rights: only the Backend knows whether something was paid.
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
      // Without the storage the page only notices what changes while it waits.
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

/**
 * For a return to another tab or browser, which does not know what was bought: whether something was paid after the page
 * was opened. What was there before can be an older purchase, so it proves nothing.
 */
export function isNewPurchase(before: Entitlements, now: Entitlements): boolean {
  const known = before.packs.map(({ purchased_at: moment }) => moment);
  return (
    now.packs.some(({ purchased_at: moment }) => !known.includes(moment)) ||
    (now.payment?.status === "active" && before.payment?.status !== "active")
  );
}

export type PaymentResult = "success" | "cancelled";

export function readPaymentResult(value: unknown): PaymentResult | null {
  return value === "success" || value === "cancelled" ? value : null;
}
