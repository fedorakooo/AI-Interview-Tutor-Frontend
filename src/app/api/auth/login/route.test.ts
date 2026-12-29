// @vitest-environment node
import { NextRequest } from "next/server";
import { afterEach, expect, it, vi } from "vitest";
import { POST } from "./route";

afterEach(() => vi.unstubAllGlobals());

function login(code?: unknown, recovery_code?: unknown) {
  return POST(
    new NextRequest("http://localhost/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ username: "admin", password: "example", totp_code: code, recovery_code }),
    }),
  );
}

it.each(["012345", "", undefined])(
  "forwards the optional code without losing leading zeros",
  async (code) => {
    const send = vi
      .fn<typeof fetch>()
      .mockResolvedValue(Response.json({ detail: "Invalid credentials" }, { status: 401 }));
    vi.stubGlobal("fetch", send);
    expect((await login(code)).status).toBe(401);
    const body = send.mock.calls[0]?.[1]?.body as URLSearchParams;
    expect(body.get("totp_code")).toBe(code || null);
  },
);

it.each(["12345", "1234567", "abcdef", 123456])(
  "rejects a malformed code before forwarding",
  async (code) => {
    const send = vi.fn();
    vi.stubGlobal("fetch", send);
    expect((await login(code)).status).toBe(400);
    expect(send).not.toHaveBeenCalled();
  },
);

const backup = "00000001-12345678-abcdefab-01234567";

it("sends a recovery code in its own form field", async () => {
  const send = vi.fn<typeof fetch>().mockResolvedValue(Response.json({}, { status: 401 }));
  vi.stubGlobal("fetch", send);
  await login(undefined, backup);
  const fields = send.mock.calls[0]?.[1]?.body as URLSearchParams;
  expect(fields.get("recovery_code")).toBe(backup);
  expect(fields.has("totp_code")).toBe(false);
});

it("rejects malformed or ambiguous second factors", async () => {
  const send = vi.fn<typeof fetch>().mockResolvedValue(Response.json({}, { status: 401 }));
  vi.stubGlobal("fetch", send);
  expect((await login("012345", backup)).status).toBe(400);
  expect((await login(undefined, "invalid")).status).toBe(400);
  expect(send).not.toHaveBeenCalled();
});
