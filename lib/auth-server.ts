import "server-only";

import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { and, eq, gt } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "@/db";
import { user_sessions, users } from "@/db/schema";
import type { User } from "@/types/auth";

const scryptAsync = promisify(scrypt);
const SESSION_COOKIE = "cinebook_session";
const SESSION_LIFETIME_SECONDS = 60 * 60 * 24 * 30;
const SESSION_LIFETIME_MS = SESSION_LIFETIME_SECONDS * 1000;
const PASSWORD_KEY_LENGTH = 64;

export type AuthenticatedUser = User;

function toPublicUser(user: typeof users.$inferSelect): User {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt.toISOString(),
  };
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = (await scryptAsync(
    password,
    salt,
    PASSWORD_KEY_LENGTH,
  )) as Buffer;

  return `scrypt$${salt}$${derivedKey.toString("hex")}`;
}

export async function verifyPassword(
  password: string,
  encodedHash: string,
): Promise<boolean> {
  const [algorithm, salt, hash] = encodedHash.split("$");
  if (algorithm !== "scrypt" || !salt || !hash || !/^[a-f\d]+$/i.test(hash)) {
    return false;
  }

  const expected = Buffer.from(hash, "hex");
  if (expected.length !== PASSWORD_KEY_LENGTH) return false;

  const actual = (await scryptAsync(password, salt, expected.length)) as Buffer;
  return timingSafeEqual(expected, actual);
}

function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function createAuthSession(userId: number): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_LIFETIME_MS);

  await db.insert(user_sessions).values({
    user_id: userId,
    token_hash: hashSessionToken(token),
    expires_at: expiresAt,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function getAuthenticatedUser(): Promise<AuthenticatedUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const [session] = await db
    .select({ user: users })
    .from(user_sessions)
    .innerJoin(users, eq(user_sessions.user_id, users.id))
    .where(
      and(
        eq(user_sessions.token_hash, hashSessionToken(token)),
        gt(user_sessions.expires_at, new Date()),
      ),
    )
    .limit(1);

  return session ? toPublicUser(session.user) : null;
}

export async function destroyAuthSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  if (token) {
    await db
      .delete(user_sessions)
      .where(eq(user_sessions.token_hash, hashSessionToken(token)));
  }

  cookieStore.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export function toUserResponse(user: typeof users.$inferSelect): User {
  return toPublicUser(user);
}
