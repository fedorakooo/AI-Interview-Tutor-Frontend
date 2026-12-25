import { describe, expect, it } from "vitest";
import type { Entitlements } from "@/lib/api/workspaces";
import { canStartInterview, getInterviewLimit } from "./limits";

const trial: Entitlements = {
  plan: "trial",
  status: "active",
  period_start: null,
  period_end: null,
  seats: { total: 1, taken: 1 },
  interviews: { limit: 3, is_monthly: false, needs_verified_email: false, renews_at: null },
  usage: { interviews_used: 0, interviews_reserved: 0 },
  packs: [],
  payment: null,
  quizzes: null,
  is_unlimited: false,
};

describe("getInterviewLimit", () => {
  it("does not read the numbers of an installation without limits", () => {
    const state = getInterviewLimit({
      ...trial,
      is_unlimited: true,
      status: "inactive",
      interviews: { ...trial.interviews, limit: 0 },
    });
    expect(state).toEqual({ kind: "unlimited" });
    expect(canStartInterview(state)).toBe(true);
  });

  it("counts the interviews that are not started yet", () => {
    const usage = { interviews_used: 1, interviews_reserved: 1 };
    expect(getInterviewLimit({ ...trial, usage })).toEqual({ kind: "available", remaining: 1 });
  });

  it("tells the end of the trial", () => {
    const usage = { interviews_used: 3, interviews_reserved: 0 };
    expect(getInterviewLimit({ ...trial, usage })).toEqual({ kind: "trial_used" });
  });

  it("asks for a verified email first", () => {
    const interviews = { ...trial.interviews, limit: 0, needs_verified_email: true };
    expect(getInterviewLimit({ ...trial, interviews })).toEqual({ kind: "needs_verified_email" });
  });

  it("names the next period of a monthly plan", () => {
    const state = getInterviewLimit({
      ...trial,
      plan: "pro",
      interviews: { ...trial.interviews, limit: 30, is_monthly: true, renews_at: "2027-01-01T00:00:00Z" },
      usage: { interviews_used: 30, interviews_reserved: 0 },
    });
    expect(state).toEqual({ kind: "period_used", renewsAt: "2027-01-01T00:00:00Z" });
  });

  it("adds the interviews of the packs to a used up period", () => {
    const pack = { interviews: 10, used: 3, reserved: 1, purchased_at: "", expires_at: "" };
    const used = {
      ...trial,
      plan: "pro" as const,
      usage: { interviews_used: 4, interviews_reserved: 0 },
      packs: [
        { ...pack, left: 6 },
        { ...pack, left: 2 },
      ],
    };
    expect(getInterviewLimit(used)).toEqual({ kind: "available", remaining: 8 });
    expect(getInterviewLimit({ ...used, status: "inactive" })).toEqual({ kind: "no_plan" });
  });

  it("tells a plan that has ended", () => {
    const interviews = { ...trial.interviews, limit: 0 };
    expect(getInterviewLimit({ ...trial, plan: "pro", status: "inactive", interviews })).toEqual({
      kind: "no_plan",
    });
  });
});
