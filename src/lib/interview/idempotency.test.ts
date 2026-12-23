import { expect, it } from "vitest";
import { createKeyKeeper } from "./idempotency";

it("keeps the key for the same request and changes it for another one", () => {
  const keyFor = createKeyKeeper();
  const first = keyFor({ topic: "a" });
  expect(keyFor({ topic: "a" })).toBe(first);
  expect(keyFor({ topic: "b" })).not.toBe(first);
});
