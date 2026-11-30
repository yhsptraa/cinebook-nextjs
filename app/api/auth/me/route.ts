import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getAuthenticatedUser, toUserResponse } from "@/lib/auth-server";
import { updateProfileSchema } from "@/lib/auth-schemas";
import { handleError, HttpError, json, readJson } from "@/lib/api";

export async function GET() {
  try {
    return json({ user: await getAuthenticatedUser() });
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) throw new HttpError(401, "Silakan login untuk mengubah profil.");

    const payload = updateProfileSchema.parse(await readJson(request));
    await db.update(users).set({ name: payload.name }).where(eq(users.id, user.id));

    const [updatedUser] = await db
      .select()
      .from(users)
      .where(eq(users.id, user.id))
      .limit(1);

    if (!updatedUser) throw new HttpError(404, "Akun tidak ditemukan.");
    return json({ user: toUserResponse(updatedUser) });
  } catch (error) {
    return handleError(error);
  }
}
