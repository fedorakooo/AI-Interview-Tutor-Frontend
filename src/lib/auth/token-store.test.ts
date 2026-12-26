import { afterEach, expect, it, vi } from "vitest";
import { tokenStore } from "./token-store";

afterEach(() => {
  vi.restoreAllMocks();
  tokenStore.clear();
});

it("keeps subscribers in sync if browser storage is unavailable", () => {
  const denied = () => { throw new DOMException("Storage denied", "SecurityError"); };
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(denied);
  vi.spyOn(Storage.prototype, "removeItem").mockImplementation(denied);
  const snapshots: (string | null)[] = [];
  const unsubscribe = tokenStore.subscribe(() => snapshots.push(tokenStore.getAccessToken()));
  try {
    tokenStore.setAccessToken("first");
    tokenStore.clear();
    expect(snapshots).toEqual(["first", null]);
  } finally {
    unsubscribe();
  }
});
