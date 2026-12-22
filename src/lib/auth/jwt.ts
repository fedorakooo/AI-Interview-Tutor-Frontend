import { decodeJwt } from "jose";

/** Decoded access token payload: decode only, never verify on the client. */
export interface AccessTokenClaims {
  id: string;
  username: string;
  role: string;
  is_blocked: boolean;
}

export function decodeAccessToken(token: string): AccessTokenClaims | null {
  try {
    return decodeJwt(token) as unknown as AccessTokenClaims;
  } catch {
    return null;
  }
}

/** The Backend renames ADMIN to PLATFORM_ADMIN in step 5.12, so both names are valid until then. */
export function isPlatformAdmin(role: string | undefined): boolean {
  return role === "ADMIN" || role === "PLATFORM_ADMIN";
}
