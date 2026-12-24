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

/** TEMP: remove ADMIN when the Backend that writes only PLATFORM_ADMIN into the tokens is deployed. */
export function isPlatformAdmin(role: string | undefined): boolean {
  return role === "ADMIN" || role === "PLATFORM_ADMIN";
}
