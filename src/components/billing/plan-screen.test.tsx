import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Payment } from "@/lib/api/payments";
import type { Entitlements } from "@/lib/api/workspaces";
import { openPaymentPage } from "@/lib/billing/payment-page";
import { renderInWorkspace, type Routes } from "@/test/workspace";
import { PlanScreen } from "./plan-screen";

vi.mock("@/lib/billing/payment-page", async (load) => ({
  ...(await load<object>()),
  openPaymentPage: vi.fn(),
}));

const payment: Payment = {
  status: "active",
  paid_until: "2027-01-01T10:00:00Z",
  cancels_at: null,
  pending_seats: null,
  pending_until: null,
  grace_until: null,
};
const deployed = {
  plan: "trial",
  status: "active",
  period_start: null,
  period_end: null,
  seats: { total: 1, taken: 1 },
  interviews: { limit: 3, is_monthly: false, needs_verified_email: false, renews_at: null },
  usage: { interviews_used: 1, interviews_reserved: 0 },
};
const trial = { ...deployed, is_unlimited: false, packs: [], payment: null, quizzes: { limit: 1, used: 0 } } as Entitlements;
const team: Entitlements = {
  ...trial,
  plan: "team",
  seats: { total: 5, taken: 3 },
  interviews: { ...trial.interviews, limit: 100, is_monthly: true },
  payment,
};
const offers = {
  plans: [
    { plan: "pro", price: { amount: 1500, currency: "USD" }, interviews_per_month: 30, is_per_seat: false },
  ],
  packs: [{ code: "p10", price: { amount: 900, currency: "USD" }, interviews: 10, valid_days: 365 }],
};
const organization = { kind: "organization", role: "admin" } as const;

function show(entitlements: unknown, found: unknown = offers, more: Routes = () => null) {
  return {
    entitlements,
    routes: (request: string, body: unknown) => {
      if (request === "GET /billing/entitlements") return entitlements;
      if (request === "GET /billing/offers") return found;
      return more(request, body);
    },
  };
}

beforeEach(() => vi.mocked(openPaymentPage).mockReset());
afterEach(() => vi.unstubAllGlobals());

describe("the plan of a personal workspace", () => {
  it("keeps the request of Pro with the Backend that is deployed today", async () => {
    renderInWorkspace(<PlanScreen />, show(deployed, null));
    expect(await screen.findByRole("button", { name: "Request Pro" })).toBeInTheDocument();
    expect(screen.queryByText("Packs of interviews")).not.toBeInTheDocument();
    expect(screen.queryByText("Quizzes used")).not.toBeInTheDocument();
  });

  it("keeps the request of Pro while the payments are off", async () => {
    renderInWorkspace(<PlanScreen />, show(trial, { plans: [], packs: [] }));
    expect(await screen.findByRole("button", { name: "Request Pro" })).toBeInTheDocument();
  });

  it("opens only the address of the answer", async () => {
    const url = "https://pay.test/checkout";
    const { requests } = renderInWorkspace(
      <PlanScreen />,
      show(trial, offers, (request) => (request === "POST /billing/checkout" ? { url } : null)),
    );
    expect(await screen.findByText("$15.00 a month")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Request Pro" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Pay for Pro" }));
    await waitFor(() => expect(openPaymentPage).toHaveBeenCalledWith(url));
    expect(requests).toContain("POST /billing/checkout");
  });

  it("offers to repeat an operation that was busy", async () => {
    let attempts = 0;
    const busy = () => Response.json({ code: "PAYMENT_BUSY", detail: "Busy" }, { status: 503 });
    renderInWorkspace(
      <PlanScreen />,
      show(trial, offers, (request) => {
        if (request !== "POST /billing/checkout") return null;
        attempts += 1;
        return attempts === 1 ? busy() : { url: "https://pay.test/2" };
      }),
    );
    fireEvent.click(await screen.findByRole("button", { name: "Pay for Pro" }));
    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
    await waitFor(() => expect(openPaymentPage).toHaveBeenCalledWith("https://pay.test/2"));
  });

  it("does not believe the address that says the payment is done", async () => {
    renderInWorkspace(<PlanScreen paymentResult="success" />, show(trial));
    expect(await screen.findByText("We are checking the payment")).toBeInTheDocument();
    expect(await screen.findByText("Trial")).toBeInTheDocument();
    expect(screen.queryByText("The payment is confirmed")).not.toBeInTheDocument();
  });

  it("explains the grace period and the end of it", async () => {
    const overdue = { ...payment, status: "past_due", grace_until: "2027-01-08T10:00:00Z" };
    const pro = { ...trial, plan: "pro", payment: overdue };
    renderInWorkspace(<PlanScreen />, show(pro));
    expect(await screen.findByText(/still works until Jan 8, 2027/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pay or change the card" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Pay for Pro" })).not.toBeInTheDocument();
  });

  it("stops the packs together with the plan", async () => {
    const pack = { interviews: 10, used: 1, reserved: 1, left: 8, purchased_at: "2026-12-01T10:00:00Z", expires_at: "2027-12-01T10:00:00Z" };
    renderInWorkspace(<PlanScreen />, show({ ...trial, plan: "pro", status: "inactive", packs: [pack] }));
    expect(await screen.findByText("8 of 10 left")).toBeInTheDocument();
    expect(screen.getByText("The packs work only while a plan is active.")).toBeInTheDocument();
    expect(await screen.findByText(/only with an active plan/)).toBeInTheDocument();
  });
});

describe("an installation without limits", () => {
  it("shows only the usage and asks for no offers", async () => {
    const max = 2147483647;
    const { requests } = renderInWorkspace(<PlanScreen paymentResult="success" />, {
      ...show({
        ...team,
        is_unlimited: true,
        payment: null,
        seats: { total: max, taken: 3 },
        interviews: { ...team.interviews, limit: max, renews_at: "2027-01-01T00:00:00Z" },
        quizzes: { limit: max, used: 4 },
      }),
      workspace: { ...organization, role: "owner" },
    });
    expect(await screen.findByText(/There is no limit/)).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/2147483|Team|Plan|Trial|payment/i);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(requests.filter((request) => request !== "GET /billing/entitlements")).toEqual([]);
  });
});

describe("the seats of an organization", () => {
  const change = {
    status: "pending",
    seats: 5,
    pending_seats: 8,
    pending_until: "2027-01-02T10:00:00Z",
    pay_url: "https://pay.test/invoice",
  };

  it("are hidden from a member", async () => {
    const { requests } = renderInWorkspace(<PlanScreen />, {
      ...show(team),
      workspace: { ...organization, role: "member" },
    });
    expect(await screen.findByText(/Only the owner and the admins/)).toBeInTheDocument();
    expect(requests).toEqual([]);
  });

  it("wait for the payment that the bank asks to confirm", async () => {
    let sent: unknown;
    renderInWorkspace(<PlanScreen />, {
      ...show(team, offers, (request, body) => {
        if (request !== "PUT /billing/seats") return null;
        sent = body;
        return change;
      }),
      workspace: organization,
    });
    fireEvent.change(await screen.findByLabelText("Number of seats"), { target: { value: "8" } });
    fireEvent.click(screen.getByRole("button", { name: "Change the seats" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(/charged to your card now/)).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Change the seats" }));
    const link = await screen.findByRole("link", { name: /Pay for the added seats/ });
    expect(link).toHaveAttribute("href", change.pay_url);
    expect(sent).toEqual({ seats: 8 });
    expect(screen.getByText(/There will be 8 seats/)).toBeInTheDocument();
  });

  it("can be cancelled and paid again after a reload", async () => {
    const waiting = { ...team, payment: { ...payment, pending_seats: 8, pending_until: change.pending_until } };
    const { requests } = renderInWorkspace(<PlanScreen />, {
      ...show(waiting, offers, (request) =>
        request === "PUT /billing/seats"
          ? Response.json({ code: "SEATS_NOT_PAID", detail: "Not paid" }, { status: 402 })
          : request === "DELETE /billing/seats/pending"
            ? Response.json(null, { status: 202 })
            : null,
      ),
      workspace: organization,
    });
    expect(await screen.findByText("The added seats wait for the payment")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try to pay again" }));
    expect(await screen.findByText(/number of seats has not changed/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancel the added seats" }));
    await waitFor(() => expect(requests).toContain("DELETE /billing/seats/pending"));
    expect(await screen.findByText(/wait for the confirmation/)).toBeInTheDocument();
  });

  it("cannot be fewer than are taken", async () => {
    renderInWorkspace(<PlanScreen />, { ...show(team), workspace: organization });
    fireEvent.change(await screen.findByLabelText("Number of seats"), { target: { value: "2" } });
    expect(screen.getByText("Enter a whole number from 3 to 10000.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Change the seats" })).toBeDisabled();
  });
});
