import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createAuthSession, toUserResponse, verifyPassword } from "@/lib/auth-server";
import { loginSchema } from "@/lib/auth-schemas";
import { handleError, HttpError, json, readJson } from "@/lib/api";

export async function POST(request: Request) {
  try {
    const payload = loginSchema.parse(await readJson(request));
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, payload.email))
      .limit(1);

    if (!user || !(await verifyPassword(payload.password, user.password_hash))) {
      throw new HttpError(401, "Email atau password salah.");
    }

    await createAuthSession(user.id);
    return json({ user: toUserResponse(user) });
  } catch (error) {
    return handleError(error);
  }
}
