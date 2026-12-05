import "server-only";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { ApiError } from "@/lib/errors";
import type { LoginInput, PublicUser, SignupInput } from "./schemas";
import { SESSION_COOKIE, SESSION_MAX_AGE_S, signSession, verifySession } from "./session-token";

const publicFields = { id: true, name: true, email: true } as const;

// Compared against when the email is unknown so login timing doesn't reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync("timing-equalizer", 10);

export async function signup(input: SignupInput): Promise<PublicUser> {
  const existing = await db.user.findUnique({ where: { email: input.email }, select: { id: true } });
  if (existing) throw new ApiError("CONFLICT", "Email already registered");
  const passwordHash = await bcrypt.hash(input.password, 10);
  return db.user.create({
    data: { name: input.name, email: input.email, passwordHash },
    select: publicFields,
  });
}

export async function login(input: LoginInput): Promise<PublicUser> {
  const user = await db.user.findUnique({ where: { email: input.email } });
  const ok = await bcrypt.compare(input.password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) throw new ApiError("UNAUTHENTICATED", "Invalid email or password");
  return { id: user.id, name: user.name, email: user.email };
}

export async function startSession(userId: string) {
  (await cookies()).set(SESSION_COOKIE, await signSession(userId, getEnv().SESSION_SECRET), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_S,
  });
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** The only way server code obtains the current user (AUTHENTICATION_AUTHORIZATION.md). */
export async function getCurrentUser(): Promise<PublicUser | null> {
  const userId = await verifySession((await cookies()).get(SESSION_COOKIE)?.value, getEnv().SESSION_SECRET);
  if (!userId) return null;
  // A valid token for a deleted user is treated as logged out.
  return db.user.findUnique({ where: { id: userId }, select: publicFields });
}

export async function requireUser(): Promise<PublicUser> {
  const user = await getCurrentUser();
  if (!user) throw new ApiError("UNAUTHENTICATED", "Please sign in");
  return user;
}
