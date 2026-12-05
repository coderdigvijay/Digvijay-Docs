import { SignJWT, jwtVerify } from "jose";

// No db/server-only imports: proxy.ts uses this too, and proxy must stay lightweight.
export const SESSION_COOKIE = "ajaia_session";
export const SESSION_MAX_AGE_S = 60 * 60 * 24 * 7;

const key = (secret: string) => new TextEncoder().encode(secret);

export async function signSession(userId: string, secret: string): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_S}s`)
    .sign(key(secret));
}

/** Returns the user id, or null for a missing/expired/tampered token. */
export async function verifySession(token: string | undefined, secret: string): Promise<string | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(secret), { algorithms: ["HS256"] });
    return payload.sub ?? null;
  } catch {
    return null;
  }
}
