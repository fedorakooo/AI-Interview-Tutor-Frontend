import { tokenStore } from "@/lib/auth/token-store";
import { parseError, withRefreshLock } from "./client";
import { core, type CoreSchemas } from "./core";

export type AccessTokenResponse = Pick<CoreSchemas["TokenResponse"], "access_token" | "auth_type">;

/** Longer than the server waits for the Backend, so that its answer can still delete the cookie. */
const LOGOUT_TIMEOUT_MS = 6_000;

export const authApi = {
  signup: (data: CoreSchemas["UserCreateRequest"]) =>
    core.post("/api/v1/auth/signup", { body: data, auth: false }),

  async login(username: string, password: string): Promise<AccessTokenResponse> {
    const response = await fetch("/api/auth/login", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    if (!response.ok) {
      const errBody = await response.json().catch(() => ({}));
      throw parseError(response.status, errBody);
    }
    return response.json() as Promise<AccessTokenResponse>;
  },

  /** Never fails and never hangs: the person leaves this browser even without a network. */
  async logout(): Promise<void> {
    tokenStore.forbidRestoring();
    const signal = AbortSignal.timeout(LOGOUT_TIMEOUT_MS);
    const request = () =>
      fetch("/api/auth/logout", { method: "POST", credentials: "same-origin", signal });
    await withRefreshLock(request, signal).catch(() => undefined);
  },

  requestPasswordReset: (email: string) =>
    core.post("/api/v1/auth/reset-password", { form: { email }, auth: false }),

  confirmPasswordReset: (token: string, newPassword: string) =>
    core.post("/api/v1/auth/reset-password/{token}", {
      path: { token },
      body: { new_password: newPassword },
      auth: false,
    }),

  requestEmailVerification: () => core.post("/api/v1/auth/verify-email"),

  confirmEmail: (token: string) =>
    core.post("/api/v1/auth/verify-email/{token}", { path: { token }, auth: false }),
};
