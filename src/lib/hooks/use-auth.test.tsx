import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, expect, it } from "vitest";
import { tokenStore } from "@/lib/auth/token-store";
import { useCacheOfOnePerson } from "./use-auth";

const tokenOf = (id: string) =>
  `e30.${btoa(JSON.stringify({ id, username: id, role: "USER", is_blocked: false })).replace(/=+$/, "")}.signature`;

afterEach(() => {
  tokenStore.clear();
  localStorage.clear();
});

it("drops the data of the previous person when the cookie opens another session", () => {
  tokenStore.setAccessToken(tokenOf("alice"));
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  renderHook(useCacheOfOnePerson, { wrapper });
  client.setQueryData(["user"], "Alice");

  tokenStore.clear();
  tokenStore.setAccessToken(tokenOf("alice"));
  expect(client.getQueryData(["user"])).toBe("Alice");

  tokenStore.clear();
  tokenStore.setAccessToken(tokenOf("bob"));
  expect(client.getQueryData(["user"])).toBeUndefined();
});
