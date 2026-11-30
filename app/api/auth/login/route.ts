import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession } from "@/lib/session";
import { readJson, toPublicUser } from "@/lib/auth-server";

const INVALID_CREDENTIALS = "Email atau password salah.";

export async function POST(request: Request) {
  const body = await readJson(request);
  if (!body) {
    return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });
  }

  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");

  if (!email || !password) {
    return NextResponse.json(
      { error: "Email dan password wajib diisi." },
      { status: 400 },
    );
  }

  try {
    const [found] = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    // Pesan sama untuk email salah dan password salah (tidak membocorkan email mana yang terdaftar)
    if (!found) {
      return NextResponse.json({ error: INVALID_CREDENTIALS }, { status: 401 });
    }

    const passwordMatches = await bcrypt.compare(password, found.password_hash);
    if (!passwordMatches) {
      return NextResponse.json({ error: INVALID_CREDENTIALS }, { status: 401 });
    }

    await createSession(found.id);
    return NextResponse.json({ user: toPublicUser(found) });
  } catch (err) {
    console.error("[auth/login]", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server." },
      { status: 500 },
    );
  }
}
