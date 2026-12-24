import { afterEach, describe, expect, it, vi } from "vitest";
import type { Payment } from "@/lib/api/payments";
import type { Entitlements } from "@/lib/api/workspaces";
import { isChangeVisible, parseSeats } from "./changes";
import { checkoutReturn, isNewPurchase, isPurchaseVisible, readPaymentResult } from "./checkout-return";
import { checkPaymentPage } from "./payment-page";
import { canBuyPlan } from "./plans";
import { formatPrice } from "./price";

const payment: Payment = {
  status: "active",
  paid_until: "2027-01-01T10:00:00Z",
  cancels_at: null,
  pending_seats: null,
  pending_until: null,
  grace_until: null,
};
const team: Entitlements = {
  plan: "team",
  status: "active",
  period_start: null,
  period_end: null,
  seats: { total: 5, taken: 3 },
  interviews: { limit: 100, is_monthly: true, needs_verified_email: false, renews_at: null },
  usage: { interviews_used: 0, interviews_reserved: 0 },
  packs: [],
  payment,
  quizzes: null,
  is_unlimited: false,
};
const pack = {
  interviews: 10,
  used: 0,
  reserved: 0,
  left: 10,
  purchased_at: "2026-12-01T10:00:00Z",
  expires_at: "2027-12-01T10:00:00Z",
};

describe("formatPrice", () => {
  it("knows how many digits a currency has", () => {
    expect(formatPrice({ amount: 1550, currency: "USD" }, "en")).toBe("$15.50");
    expect(formatPrice({ amount: 1550, currency: "JPY" }, "en")).toBe("¥1,550");
  });

  it("counts the seats without losing cents", () => {
    expect(formatPrice({ amount: 1999, currency: "USD" }, "en", 3)).toBe("$59.97");
  });
});

describe("checkPaymentPage", () => {
  it("keeps the address of the answer", () => {
    expect(checkPaymentPage("https://pay.test/c?id=1")).toBe("https://pay.test/c?id=1");
  });

  it.each(["javascript:alert(1)", "data:text/html,x", "/plan", ""])("refuses %j", (url) => {
    expect(() => checkPaymentPage(url)).toThrow();
  });
});

describe("the return from the payment page", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    sessionStorage.clear();
  });
  const purchase = { workspaceId: "w", kind: "pack" as const, knownPacks: [pack.purchased_at] };

  it("remembers what the tab was paying for", () => {
    checkoutReturn.save(purchase);
    expect(checkoutReturn.read()).toEqual(purchase);
  });

  it.each(["{", "null", '{"workspaceId":1}'])("ignores a broken value %j", (value) => {
    sessionStorage.setItem("ait_checkout", value);
    expect(checkoutReturn.read()).toBeNull();
  });

  it("works without a storage", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("Blocked");
    });
    expect(() => checkoutReturn.save(purchase)).not.toThrow();
  });

  it("takes only the known results from the address", () => {
    expect(["success", "cancelled", "paid", undefined].map(readPaymentResult)).toEqual([
      "success",
      "cancelled",
      null,
      null,
    ]);
  });

  it("sees a new pack and not an old one", () => {
    const next = { ...pack, purchased_at: "2026-12-05T10:00:00Z" };
    expect(isPurchaseVisible(purchase, { ...team, packs: [pack] })).toBe(false);
    expect(isPurchaseVisible(purchase, { ...team, packs: [pack, next] })).toBe(true);
  });

  it("sees a plan only when it is paid, and never guesses what was bought", () => {
    const plan = { ...purchase, kind: "plan" as const };
    expect(isPurchaseVisible(plan, team)).toBe(true);
    expect(isPurchaseVisible(plan, { ...team, payment: null })).toBe(false);
    expect(isPurchaseVisible(null, team)).toBe(false);
  });

  it("without the memory of the tab believes only what changes later", () => {
    const next = { ...pack, purchased_at: "2026-12-05T10:00:00Z" };
    const trial = { ...team, payment: null };
    expect(isNewPurchase(team, team)).toBe(false);
    expect(isNewPurchase({ ...team, packs: [pack] }, { ...team, packs: [pack] })).toBe(false);
    expect(isNewPurchase(team, trial)).toBe(false);
    expect(isNewPurchase({ ...team, packs: [pack] }, { ...team, packs: [pack, next] })).toBe(true);
    expect(isNewPurchase(trial, team)).toBe(true);
  });
});

describe("canBuyPlan", () => {
  it.each([
    ["a trial", { plan: "trial", payment: null }, true],
    ["a pilot", { plan: "team_pilot", payment: null }, true],
    ["no plan", { plan: null, status: "inactive", payment: null }, true],
    ["a plan given by the team", { payment: null }, false],
    ["a paid plan", {}, false],
    ["an unpaid invoice", { status: "inactive", payment: { ...payment, status: "past_due" } }, false],
    ["an ended subscription", { status: "inactive", payment: { ...payment, status: "ended" } }, true],
  ] as [string, Partial<Entitlements>, boolean][])("answers for %s", (_name, changes, expected) => {
    expect(canBuyPlan({ ...team, ...changes })).toBe(expected);
  });
});

describe("isChangeVisible", () => {
  const withPayment = (changes: Partial<Payment>) => ({
    ...team,
    payment: { ...payment, ...changes },
  });

  it("follows the renewal", () => {
    const cancelled = withPayment({ cancels_at: payment.paid_until });
    expect(isChangeVisible({ kind: "renewal", renews: false }, team)).toBe(false);
    expect(isChangeVisible({ kind: "renewal", renews: false }, cancelled)).toBe(true);
    expect(isChangeVisible({ kind: "renewal", renews: true }, cancelled)).toBe(false);
  });

  it("follows the seats that wait for their payment", () => {
    const waiting = withPayment({ pending_seats: 8 });
    expect(isChangeVisible({ kind: "pending_seats", seats: 8 }, team)).toBe(false);
    expect(isChangeVisible({ kind: "pending_seats", seats: 8 }, waiting)).toBe(true);
    expect(isChangeVisible({ kind: "seats", seats: 8 }, waiting)).toBe(false);
    expect(isChangeVisible({ kind: "no_pending_seats" }, waiting)).toBe(false);
    expect(isChangeVisible({ kind: "no_pending_seats" }, team)).toBe(true);
  });
});

it.each([
  ["5", 5],
  ["3", 3],
  ["2", null],
  ["10001", null],
  ["4.5", null],
  ["-4", null],
  ["1e3", null],
  ["", null],
])("reads the seats %j", (value, expected) => {
  expect(parseSeats(value, 3)).toBe(expected);
});
