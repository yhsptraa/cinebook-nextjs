import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { destroySession, getSessionUserId } from "@/lib/session";
import { toPublicUser } from "@/lib/auth-server";

/** Dipakai frontend saat halaman dimuat untuk tahu siapa yang sedang login. */
export async function GET() {
  const userId = await getSessionUserId();
  if (userId === null) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  try {
    const [row] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!row) {
      // user sudah dihapus dari database tapi cookie masih ada
      await destroySession();
      return NextResponse.json({ user: null }, { status: 401 });
    }

    return NextResponse.json({ user: toPublicUser(row) });
  } catch (err) {
    console.error("[auth/me]", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server." },
      { status: 500 },
    );
  }
}
