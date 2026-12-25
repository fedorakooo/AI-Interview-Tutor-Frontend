import type { Entitlements } from "@/lib/api/workspaces";

export const MAX_SEATS = 10_000;

/** What the person asked for. The entitlements show it only after the payment provider confirms it. */
export type SubscriptionChange =
  | { kind: "renewal"; renews: boolean }
  | { kind: "seats"; seats: number }
  | { kind: "pending_seats"; seats: number }
  | { kind: "no_pending_seats" };

export function isChangeVisible(
  change: SubscriptionChange,
  { payment, seats }: Entitlements,
): boolean {
  switch (change.kind) {
    case "renewal":
      return !payment || (payment.cancels_at === null) === change.renews;
    case "seats":
      return seats.total === change.seats;
    case "pending_seats":
      // The seats can be paid before the page sees that they were waiting.
      return payment?.pending_seats === change.seats || seats.total === change.seats;
    case "no_pending_seats":
      return !payment?.pending_seats;
  }
}

/** Reads the number of seats from a field. Returns null when the plan cannot have so many. */
export function parseSeats(value: string, taken: number): number | null {
  const seats = /^\d+$/.test(value.trim()) ? Number(value) : NaN;
  return seats >= Math.max(1, taken) && seats <= MAX_SEATS ? seats : null;
}
