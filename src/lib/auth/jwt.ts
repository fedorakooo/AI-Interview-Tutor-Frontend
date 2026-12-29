import { decodeJwt } from "jose";
import { z } from "zod";

/** Decoded access token payload: decode only, never verify on the client. */
const claims = z.object({
  id: z.string().min(1),
  auth_version: z.number().int().optional(),
  username: z.string(),
  role: z.string(),
  is_blocked: z.boolean(),
});

export type AccessTokenClaims = z.infer<typeof claims>;

export function decodeAccessToken(token: string): AccessTokenClaims | null {
  try {
    return claims.safeParse(decodeJwt(token)).data ?? null;
  } catch {
    return null;
  }
}

/** TEMP: remove ADMIN when the Backend that writes only PLATFORM_ADMIN into the tokens is deployed. */
export function isPlatformAdmin(role: string | undefined): boolean {
  return role === "ADMIN" || role === "PLATFORM_ADMIN";
}
