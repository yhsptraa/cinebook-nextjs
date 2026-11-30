import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createAuthSession, hashPassword, toUserResponse } from "@/lib/auth-server";
import { registerSchema } from "@/lib/auth-schemas";
import { handleError, HttpError, json, readJson } from "@/lib/api";

function isDuplicateEmailError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "ER_DUP_ENTRY"
  );
}

export async function POST(request: Request) {
  try {
    const payload = registerSchema.parse(await readJson(request));
    const [existingUser] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, payload.email))
      .limit(1);

    if (existingUser) {
      throw new HttpError(409, "Email sudah terdaftar. Silakan login.");
    }

    let createdUser: typeof users.$inferSelect | undefined;
    try {
      await db.insert(users).values({
        name: payload.name,
        email: payload.email,
        password_hash: await hashPassword(payload.password),
      });

      [createdUser] = await db
        .select()
        .from(users)
        .where(eq(users.email, payload.email))
        .limit(1);
    } catch (error) {
      if (isDuplicateEmailError(error)) {
        throw new HttpError(409, "Email sudah terdaftar. Silakan login.");
      }
      throw error;
    }

    if (!createdUser) throw new Error("Akun gagal dibuat.");

    await createAuthSession(createdUser.id);
    return json({ user: toUserResponse(createdUser) }, 201);
  } catch (error) {
    return handleError(error);
  }
}
