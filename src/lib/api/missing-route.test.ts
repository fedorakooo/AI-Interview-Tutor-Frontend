import { expect, it } from "vitest";
import { AppError, NETWORK_ERROR } from "./client";
import { hasRoute } from "./missing-route";

const refusal = (status: number, code?: string) =>
  Promise.reject(new AppError("Refused", status, code));

it.each([
  ["an answer", () => Promise.resolve({}), true],
  ["a refusal", () => refusal(403, "WORKSPACE_ACCESS_DENIED"), true],
  ["a missing workspace", () => refusal(404, "WORKSPACE_NOT_FOUND"), true],
  ["a failure of the server", () => refusal(500, "INTERNAL_ERROR"), true],
  ["the general 404", () => refusal(404, "NOT_FOUND"), false],
  ["a 404 without a code", () => refusal(404), false],
])("reads %s", async (_name, request, expected) => {
  expect(await hasRoute(request())).toBe(expected);
});

it("does not decide without a network", async () => {
  await expect(hasRoute(refusal(0, NETWORK_ERROR))).rejects.toThrow();
});
