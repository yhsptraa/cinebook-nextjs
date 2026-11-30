"use client";

import Link from "next/link";
import { useAuth } from "@/components/auth/AuthProvider";

/**
 * Taruh komponen ini di dalam Header kalian (sisi kanan navbar).
 * Guest  -> tombol Masuk / Daftar
 * Login  -> avatar + nama (link ke /profile) + tombol Keluar
 */
export default function UserMenu() {
  const { status, user, logout } = useAuth();

  if (status === "loading") {
    return <div className="h-9 w-28 animate-pulse rounded-lg bg-white/10" />;
  }

  if (status === "guest" || !user) {
    return (
      <div className="flex items-center gap-2">
        <Link
          href="/login"
          className="rounded-lg px-4 py-2 text-sm font-medium text-neutral-200 transition hover:bg-white/10"
        >
          Masuk
        </Link>
        <Link
          href="/register"
          className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-500"
        >
          Daftar
        </Link>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <Link
        href="/profile"
        className="flex items-center gap-2 rounded-lg px-2 py-1.5 transition hover:bg-white/10"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-red-600 text-sm font-bold text-white">
          {user.name.charAt(0).toUpperCase()}
        </span>
        <span className="hidden text-sm font-medium text-neutral-100 sm:block">
          {user.name.split(" ")[0]}
        </span>
      </Link>
      <button
        type="button"
        onClick={logout}
        className="rounded-lg border border-white/15 px-3 py-1.5 text-sm text-neutral-200 transition hover:bg-white/10"
      >
        Keluar
      </button>
    </div>
  );
}
