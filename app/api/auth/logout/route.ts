import { destroyAuthSession } from "@/lib/auth-server";
import { handleError, json } from "@/lib/api";

export async function POST() {
  try {
    await destroyAuthSession();
    return json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
