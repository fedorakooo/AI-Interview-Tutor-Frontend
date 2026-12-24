import type { components } from "../../src/lib/contracts/platform-core";
import type { Answer } from "./organization";

type Schemas = components["schemas"];
type Entitlements = Schemas["EntitlementsResponse"];
type Payment = Schemas["PaymentResponse"];

const NOW = "2026-12-01T10:00:00Z";
export const PAID_UNTIL = "2027-01-01T10:00:00Z";
export const PAYMENT_SITE = "https://payments.test";

const refuse = (status: number, code: string): Answer => [status, { code, detail: code }];
const usd = (amount: number) => ({ amount, currency: "USD" });

/** The online payments of one workspace. Nothing changes until `confirm`, like without a webhook. */
export class FakeBilling {
  areOffersOn = true;
  changes: Partial<Entitlements> = {};
  /** A code to answer the next change with. */
  refusal: [status: number, code: string] | null = null;
  isBankAsking = false;
  private pending: (() => void) | null = null;

  constructor(readonly kind: Schemas["WorkspaceKind"]) {}

  /** The payment provider tells the Backend about the last operation. */
  confirm(): void {
    this.pending?.();
    this.pending = null;
  }

  activate(payment: Partial<Payment> = {}, seats = 1): void {
    const isTeam = this.kind === "organization";
    this.changes = {
      ...this.changes,
      plan: isTeam ? "team" : "pro",
      status: "active",
      period_start: NOW,
      period_end: PAID_UNTIL,
      interviews: {
        limit: isTeam ? 20 * seats : 30,
        is_monthly: true,
        needs_verified_email: false,
        renews_at: PAID_UNTIL,
      },
      payment: {
        status: "active",
        paid_until: PAID_UNTIL,
        cancels_at: null,
        pending_seats: null,
        pending_until: null,
        grace_until: null,
        ...payment,
      },
    };
    if (isTeam) this.changes.seats = { total: seats, taken: 2 };
  }

  addPack(): void {
    const pack = {
      interviews: 10,
      used: 0,
      reserved: 0,
      left: 10,
      purchased_at: NOW,
      expires_at: "2027-12-01T10:00:00Z",
    };
    this.changes.packs = [...(this.changes.packs ?? []), pack];
  }

  answer(method: string, path: string, body: unknown): Answer | null {
    const isKnown = path.startsWith("/billing/") && path !== "/billing/entitlements";
    if (!isKnown) return null;
    if (method !== "GET" && this.refusal) {
      const refusal = refuse(...this.refusal);
      this.refusal = null;
      return refusal;
    }
    const { payment, seats } = this.changes;
    switch (`${method} ${path}`) {
      case "GET /billing/offers":
        return [200, this.offers()];
      case "POST /billing/checkout": {
        const { seats: chosen } = body as Schemas["PlanCheckoutRequest"];
        this.pending = () => this.activate({}, chosen ?? 1);
        return [200, { url: `${PAYMENT_SITE}/checkout` }];
      }
      case "POST /billing/packs/checkout":
        this.pending = () => this.addPack();
        return [200, { url: `${PAYMENT_SITE}/checkout` }];
      case "POST /billing/portal":
        return [200, { url: `${PAYMENT_SITE}/portal` }];
      case "PUT /billing/seats": {
        const next = (body as Schemas["SeatsChangeRequest"]).seats;
        const isWaiting = this.isBankAsking && next > (seats?.total ?? 0);
        const until = "2026-12-02T09:00:00Z";
        this.pending = () =>
          isWaiting
            ? this.setPayment({ pending_seats: next, pending_until: until })
            : this.activate({}, next);
        return [
          202,
          {
            status: isWaiting ? "pending" : "accepted",
            seats: isWaiting ? (seats?.total ?? 0) : next,
            pending_seats: isWaiting ? next : null,
            pending_until: isWaiting ? until : null,
            pay_url: isWaiting ? `${PAYMENT_SITE}/invoice` : null,
          } satisfies Schemas["SeatsChangeResponse"],
        ];
      }
      case "DELETE /billing/seats/pending":
        this.pending = () => this.setPayment({ pending_seats: null, pending_until: null });
        return [202, null];
      case "PUT /billing/cancellation":
        this.pending = () => this.setPayment({ cancels_at: payment?.paid_until ?? null });
        return [202, null];
      case "DELETE /billing/cancellation":
        this.pending = () => this.setPayment({ cancels_at: null });
        return [202, null];
    }
    return null;
  }

  private setPayment(changes: Partial<Payment>): void {
    if (this.changes.payment) this.changes.payment = { ...this.changes.payment, ...changes };
  }

  private offers(): Schemas["OffersResponse"] {
    if (!this.areOffersOn) return { plans: [], packs: [] };
    return {
      plans: [
        this.kind === "organization"
          ? { plan: "team", price: usd(2000), interviews_per_month: 20, is_per_seat: true }
          : { plan: "pro", price: usd(1500), interviews_per_month: 30, is_per_seat: false },
      ],
      packs: [{ code: "pack-10", price: usd(900), interviews: 10, valid_days: 365 }],
    };
  }
}
