import { focusManager } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { I18nProvider } from "@/lib/i18n/provider";
import { MfaSetup } from "./mfa-setup";

afterEach(() => vi.unstubAllGlobals());

const start = "Set up two-factor authentication";
const confirm = "Enable two-factor authentication";
const rotate = "Generate new recovery codes";
const replace = "Replace lost authenticator";
const confirmReplacement = "Confirm new authenticator";
const saved = "I’ve saved my codes";
const codes = Array.from(
  { length: 10 },
  (_, index) => `01234567-89abcdef-01234567-89abcde${index}`,
);

function show() {
  const logout = vi.fn();
  const send = vi.fn<typeof fetch>();
  vi.stubGlobal("fetch", send);
  render(
    <I18nProvider>
      <MfaSetup onEnabled={logout} />
    </I18nProvider>,
  );
  return { send, logout };
}

function setupResponse(secret: string) {
  return Response.json({ secret, otpauth_uri: `otpauth://totp/test?secret=${secret}` });
}

function enterCode(action = confirm) {
  fireEvent.change(screen.getByLabelText("Authenticator code"), { target: { value: "012345" } });
  fireEvent.click(screen.getByRole("button", { name: action }));
}

it("requires a recovery sign-in before displaying a replacement key", async () => {
  const { send, logout } = show();
  send.mockResolvedValueOnce(Response.json({}, { status: 403 }));
  fireEvent.click(screen.getByRole("button", { name: replace }));
  expect(await screen.findByRole("alert")).toHaveTextContent(/sign in with a recovery code/);
  expect(screen.queryByRole("img")).not.toBeInTheDocument();
  expect(logout).not.toHaveBeenCalled();
});

it("replaces a lost authenticator only after confirming the new key", async () => {
  const { send, logout } = show();
  send
    .mockResolvedValueOnce(setupResponse("NEWKEY"))
    .mockResolvedValueOnce(Response.json({}, { status: 401 }))
    .mockResolvedValueOnce(Response.json({ verified: true, recovery_codes: codes }));
  fireEvent.click(screen.getByRole("button", { name: replace }));
  expect(await screen.findByText("NEWKEY")).toBeVisible();
  expect(screen.getByRole("img", { name: "Authenticator QR code" })).toBeVisible();
  expect(send).toHaveBeenLastCalledWith(
    "http://localhost/api/v1/auth/mfa/replacement/setup",
    expect.objectContaining({ method: "POST" }),
  );
  enterCode(confirmReplacement);
  expect(await screen.findByRole("alert")).toBeVisible();
  expect(screen.queryByRole("list")).not.toBeInTheDocument();
  expect(screen.getByText("NEWKEY")).toBeVisible();
  enterCode(confirmReplacement);
  const list = await screen.findByRole("list", { name: "Recovery codes" });
  expect(within(list).getAllByRole("listitem")).toHaveLength(10);
  expect(send).toHaveBeenLastCalledWith(
    "http://localhost/api/v1/auth/mfa/replacement/verify",
    expect.objectContaining({ method: "POST", body: JSON.stringify({ code: "012345" }) }),
  );
  expect(screen.queryByText("NEWKEY")).not.toBeInTheDocument();
  expect(logout).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: saved }));
  expect(logout).toHaveBeenCalledOnce();
  expect(list).not.toBeInTheDocument();
});

it.each([400, 403])("clears the replacement key when confirmation expires (%i)", async (status) => {
  const { send, logout } = show();
  send
    .mockResolvedValueOnce(setupResponse("STALE"))
    .mockResolvedValueOnce(Response.json({}, { status }));
  fireEvent.click(screen.getByRole("button", { name: replace }));
  await screen.findByText("STALE");
  enterCode(confirmReplacement);
  expect(await screen.findByRole("alert")).toHaveTextContent(
    /expired|sign in with a recovery code/,
  );
  expect(screen.queryByRole("img")).not.toBeInTheDocument();
  expect(screen.queryByText("STALE")).not.toBeInTheDocument();
  expect(logout).not.toHaveBeenCalled();
});

it("replaces an interrupted setup and waits for recovery codes to be saved before logout", async () => {
  const { send, logout } = show();
  send
    .mockResolvedValueOnce(setupResponse("FIRST"))
    .mockResolvedValueOnce(setupResponse("SECOND"))
    .mockResolvedValueOnce(Response.json({ verified: true, recovery_codes: codes }));
  fireEvent.click(screen.getByRole("button", { name: start }));
  expect(await screen.findByText("FIRST")).toBeVisible();
  const qr = screen.getByRole("img", { name: "Authenticator QR code" });
  expect(qr.tagName).toBe("svg");
  expect(send).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(screen.queryByText("FIRST")).not.toBeInTheDocument();
  expect(qr).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: start }));
  expect(await screen.findByText("SECOND")).toBeVisible();
  expect(logout).not.toHaveBeenCalled();
  enterCode();
  const list = await screen.findByRole("list", { name: "Recovery codes" });
  expect(
    within(list)
      .getAllByRole("listitem")
      .map((item) => item.textContent),
  ).toEqual(codes);
  expect(screen.queryByRole("img")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Download codes" })).toBeVisible();
  expect(logout).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: saved }));
  await waitFor(() => expect(logout).toHaveBeenCalledTimes(1));
  expect(list).not.toBeInTheDocument();
  expect(screen.queryByText("SECOND")).not.toBeInTheDocument();
  expect(send).toHaveBeenLastCalledWith(
    "http://localhost/api/v1/auth/mfa/verify",
    expect.objectContaining({ method: "POST", body: JSON.stringify({ code: "012345" }) }),
  );
});

it("starts no request in the background while the recovery codes are shown", async () => {
  const { send } = show();
  send
    .mockResolvedValueOnce(setupResponse("KEY"))
    .mockResolvedValueOnce(Response.json({ verified: true, recovery_codes: codes }));
  const returnToTab = vi.fn();
  const unsubscribe = focusManager.subscribe(returnToTab);
  fireEvent.click(screen.getByRole("button", { name: start }));
  await screen.findByText("KEY");
  enterCode();
  await screen.findByRole("list", { name: "Recovery codes" });
  fireEvent(window, new Event("visibilitychange"));
  expect(returnToTab).not.toHaveBeenCalledWith(true);
  fireEvent.click(screen.getByRole("button", { name: saved }));
  expect(focusManager.isFocused()).toBe(true);
  unsubscribe();
});

it("clears an expired setup and offers another attempt", async () => {
  const { send, logout } = show();
  send
    .mockResolvedValueOnce(setupResponse("EXPIRED"))
    .mockResolvedValueOnce(
      Response.json({ detail: "MFA is not configured for this account" }, { status: 400 }),
    );
  fireEvent.click(screen.getByRole("button", { name: start }));
  await screen.findByText("EXPIRED");
  enterCode();
  expect(await screen.findByRole("alert")).toHaveTextContent(/expired/);
  expect(screen.queryByText("EXPIRED")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: start })).toBeEnabled();
  expect(logout).not.toHaveBeenCalled();
});

it("requires a fresh authenticator code to replace the previous recovery codes", async () => {
  const { send, logout } = show();
  send.mockResolvedValueOnce(
    Response.json({ detail: "MFA is already configured" }, { status: 409 }),
  );
  fireEvent.click(screen.getByRole("button", { name: start }));
  expect(await screen.findByRole("status")).toHaveTextContent(/enabled/);
  expect(screen.queryByRole("button", { name: start })).not.toBeInTheDocument();
  expect(screen.queryByRole("img")).not.toBeInTheDocument();
  send
    .mockResolvedValueOnce(Response.json({ detail: "Invalid MFA code" }, { status: 401 }))
    .mockResolvedValueOnce(Response.json({ recovery_codes: codes }));
  enterCode(rotate);
  expect(await screen.findByRole("alert")).toBeVisible();
  expect(screen.queryByRole("list")).not.toBeInTheDocument();
  enterCode(rotate);
  expect(await screen.findByRole("list", { name: "Recovery codes" })).toBeVisible();
  expect(send).toHaveBeenLastCalledWith(
    "http://localhost/api/v1/auth/mfa/recovery-codes",
    expect.objectContaining({ method: "POST", body: JSON.stringify({ code: "012345" }) }),
  );
  expect(logout).not.toHaveBeenCalled();
});
