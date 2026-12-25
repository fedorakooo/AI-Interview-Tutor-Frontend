import { apiRequest, parseError } from "./client";
import { core, type CoreSchemas } from "./core";

export type AccessTokenResponse = Pick<CoreSchemas["TokenResponse"], "access_token" | "auth_type">;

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

  async logout() {
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
    } catch {
      // Cookie/session cleanup on the client still proceeds.
    }
  },

  requestPasswordReset: (email: string) =>
    apiRequest<unknown>("/api/v1/auth/reset-password", {
      method: "POST",
      form: { email },
      auth: false,
    }),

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
