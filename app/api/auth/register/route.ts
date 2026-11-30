import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession } from "@/lib/session";
import {
  isDuplicateEntryError,
  readJson,
  toPublicUser,
} from "@/lib/auth-server";
import {
  validateEmail,
  validateName,
  validatePassword,
} from "@/lib/validation";

export async function POST(request: Request) {
  const body = await readJson(request);
  if (!body) {
    return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });
  }

  const name = String(body.name ?? "").trim();
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");

  const validationError =
    validateName(name) ??
    validateEmail(email) ??
    validatePassword(password) ??
    (password.length > 72 ? "Password maksimal 72 karakter." : undefined);

  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  try {
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existing.length > 0) {
      return NextResponse.json(
        { error: "Email sudah terdaftar. Silakan login." },
        { status: 409 },
      );
    }

    const password_hash = await bcrypt.hash(password, 10);
    const [{ id }] = await db
      .insert(users)
      .values({ name, email, password_hash })
      .$returningId();

    const [created] = await db
      .select()
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

    await createSession(created.id);
    return NextResponse.json({ user: toPublicUser(created) }, { status: 201 });
  } catch (err) {
    if (isDuplicateEntryError(err)) {
      return NextResponse.json(
        { error: "Email sudah terdaftar. Silakan login." },
        { status: 409 },
      );
    }
    console.error("[auth/register]", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server." },
      { status: 500 },
    );
  }
}
