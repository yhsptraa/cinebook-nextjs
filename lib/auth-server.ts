import "server-only";
import type { users } from "@/db/schema";
import type { User } from "@/types/auth";

type UserRow = typeof users.$inferSelect;

/** Mengubah baris database menjadi data aman untuk frontend (tanpa password). */
export function toPublicUser(row: UserRow): User {
  return {
    id: String(row.id),
    name: row.name,
    email: row.email,
    createdAt: row.createdAt.toISOString(),
  };
}

/** True kalau error berasal dari duplikat nilai unik (email sudah terdaftar). */
export function isDuplicateEntryError(err: unknown): boolean {
  let current: unknown = err;
  for (let i = 0; i < 4 && current; i++) {
    if (
      typeof current === "object" &&
      "code" in current &&
      (current as { code?: unknown }).code === "ER_DUP_ENTRY"
    ) {
      return true;
    }
    current = (current as { cause?: unknown }).cause;
  }
  return false;
}

/** Membaca body JSON dengan aman. Mengembalikan null kalau bukan JSON object. */
export async function readJson(
  request: Request,
): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await request.json();
    return body && typeof body === "object"
      ? (body as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}
