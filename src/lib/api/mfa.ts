import { z } from "zod";
import { core } from "./core";

const setupSchema = z
  .object({
    secret: z.string().min(1),
    otpauth_uri: z.string().startsWith("otpauth://totp/").max(2048),
  })
  .refine(({ secret, otpauth_uri }) => {
    try {
      return new URL(otpauth_uri).searchParams.get("secret") === secret;
    } catch {
      return false;
    }
  });

const recoverySchema = z.object({
  recovery_codes: z.array(z.string().regex(/^[0-9a-f]{8}(?:-[0-9a-f]{8}){3}$/)).length(10),
});
const confirmationSchema = recoverySchema.extend({ verified: z.literal(true) });

export type Enrollment = "enroll" | "rebind";

export const mfaApi = {
  async start(mode: Enrollment) {
    const response = await core.post(
      mode === "rebind" ? "/api/v1/auth/mfa/replacement/setup" : "/api/v1/auth/mfa/setup",
    );
    return setupSchema.parse(response);
  },

  async confirm(mode: Enrollment, code: string) {
    const response = await core.post(
      mode === "rebind" ? "/api/v1/auth/mfa/replacement/verify" : "/api/v1/auth/mfa/verify",
      { body: { code } },
    );
    return confirmationSchema.parse(response).recovery_codes;
  },

  async regenerate(code: string) {
    const response = await core.post("/api/v1/auth/mfa/recovery-codes", { body: { code } });
    return recoverySchema.parse(response).recovery_codes;
  },
};
