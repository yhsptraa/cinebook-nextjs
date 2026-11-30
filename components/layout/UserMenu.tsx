"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth/AuthProvider";

type UserMenuProps = {
  variant?: "desktop" | "mobile";
  onNavigate?: () => void;
};

export default function UserMenu({
  variant = "desktop",
  onNavigate,
}: UserMenuProps) {
  const { status, user, logout } = useAuth();
  const [error, setError] = useState("");
  const isMobile = variant === "mobile";
  const wrapperClass = isMobile
    ? "grid grid-cols-2 gap-3"
    : "flex items-center gap-2";
  const linkClass = isMobile
    ? "rounded-full border border-[var(--color-border-strong)] px-3 py-3 text-center text-sm font-semibold text-[var(--color-primary)] no-underline transition-colors hover:bg-[var(--color-surface-muted)]"
    : "rounded-full px-3 py-2 text-sm font-semibold text-[var(--color-text-secondary)] no-underline transition-colors hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-primary)]";
  const primaryLinkClass = isMobile
    ? "rounded-full bg-[var(--color-primary)] px-3 py-3 text-center text-sm font-semibold text-[var(--color-on-primary)] no-underline transition-colors hover:bg-[var(--color-primary-hover)]"
    : "rounded-full bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-[var(--color-on-primary)] no-underline transition-colors hover:bg-[var(--color-primary-hover)]";

  async function handleLogout() {
    setError("");
    try {
      await logout();
      onNavigate?.();
    } catch (logoutError) {
      setError(
        logoutError instanceof Error
          ? logoutError.message
          : "Tidak dapat keluar. Coba lagi.",
      );
    }
  }

  if (status === "loading") {
    return <div className="h-9 w-28 animate-pulse rounded-lg bg-[var(--color-surface-muted)]" />;
  }

  if (status === "guest" || !user) {
    return (
      <div className={wrapperClass}>
        <Link href="/login" onClick={onNavigate} className={linkClass}>
          Masuk
        </Link>
        <Link href="/register" onClick={onNavigate} className={primaryLinkClass}>
          Daftar
        </Link>
      </div>
    );
  }

  return (
    <div className={isMobile ? "space-y-3" : "space-y-1"}>
      <div className={wrapperClass}>
        <Link href="/profile" onClick={onNavigate} className={linkClass}>
          Profil · {user.name.split(" ")[0]}
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className={isMobile ? primaryLinkClass : linkClass}
        >
          Keluar
        </button>
      </div>
      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
