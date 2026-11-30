"use client";

import { useState } from "react";
import Link from "next/link";

type NavbarProps = {
  audience?: "guest" | "user";
};

const navigation = [
  { href: "/#now-playing-title", label: "Now playing" },
  { href: "/#coming-soon-title", label: "Coming soon" },
  { href: "/history", label: "History" },
  { href: "/food", label: "Food & beverage" },
  { href: "/cinemas", label: "Cinemas" },
];

export default function Navbar({ audience = "guest" }: NavbarProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const closeMenu = () => setIsMenuOpen(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[var(--color-border)]/80 bg-[var(--color-surface)]/95 shadow-[0_3px_18px_rgba(48,20,29,0.04)] backdrop-blur-md">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex h-[4.25rem] w-full max-w-7xl min-w-0 items-center justify-between gap-3 px-4 sm:gap-5 sm:px-6 lg:h-[4.5rem] lg:px-8"
      >
        <Link
          href="/"
          aria-label="CineBook home"
          className="shrink-0 font-[family-name:var(--font-Lora)] text-[1.45rem] font-medium tracking-[-0.06em] text-[var(--color-primary)] no-underline sm:text-[1.55rem]"
        >
          Cine<span className="font-semibold text-[var(--color-accent)]">Book</span>
        </Link>

        <div className="hidden min-w-0 flex-1 items-center justify-center gap-4 lg:flex xl:gap-7">
          {navigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="whitespace-nowrap text-[0.72rem] font-semibold uppercase tracking-[0.09em] text-[var(--color-text-secondary)] no-underline transition-colors hover:text-[var(--color-primary)] xl:text-xs"
            >
              {item.label}
            </Link>
          ))}
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-3 sm:gap-4">
          {audience === "guest" ? (
            <div className="hidden items-center gap-3 md:flex">
              <Link
                href="/login"
                className="whitespace-nowrap text-xs font-semibold tracking-wide text-[var(--color-text-secondary)] no-underline transition-colors hover:text-[var(--color-primary)] lg:text-sm"
              >
                Login
              </Link>
              <Link
                href="/register"
                className="whitespace-nowrap rounded-full bg-[var(--color-primary)] px-4 py-2 text-xs font-semibold text-[var(--color-on-primary)] no-underline transition-colors hover:bg-[var(--color-primary-hover)] lg:text-sm"
              >
                Register
              </Link>
            </div>
          ) : null}

          <label className="hidden w-40 items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 transition-colors focus-within:border-[var(--color-primary)] xl:flex">
            <i
              aria-hidden="true"
              className="fa-solid fa-magnifying-glass shrink-0 text-sm text-[var(--color-text-secondary)]"
            />
            <input
              type="search"
              name="search"
              placeholder="Search movies"
              aria-label="Search movies"
              className="min-w-0 w-full border-0 bg-transparent text-xs text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-disabled)]"
            />
          </label>

          <button
            type="button"
            onClick={() => setIsMenuOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={isMenuOpen}
            aria-controls="mobile-navigation"
            className="inline-flex size-10 items-center justify-center rounded-full text-[var(--color-primary)] transition-colors hover:bg-[var(--color-primary-soft)] lg:hidden"
          >
            <i aria-hidden="true" className="fa-solid fa-bars text-xl" />
          </button>
        </div>
      </nav>

      <div
        className={`fixed inset-0 z-50 bg-[var(--color-overlay)] transition-opacity duration-200 lg:hidden ${
          isMenuOpen
            ? "visible opacity-100"
            : "invisible pointer-events-none opacity-0"
        }`}
        aria-hidden={!isMenuOpen}
        onClick={closeMenu}
      >
        <div
          id="mobile-navigation"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          className={`ml-auto flex h-full w-[min(88vw,22rem)] max-w-full flex-col overflow-y-auto bg-[var(--color-surface)] p-6 shadow-2xl transition-transform duration-200 ${
            isMenuOpen ? "translate-x-0" : "translate-x-full"
          }`}
          onClick={(event) => event.stopPropagation()}
        >
          <div className="mb-8 flex items-center justify-between">
            <Link
              href="/"
              onClick={closeMenu}
              className="font-[family-name:var(--font-Lora)] text-xl font-medium tracking-[-0.06em] text-[var(--color-primary)] no-underline"
            >
              Cine<span className="font-semibold text-[var(--color-accent)]">Book</span>
            </Link>

            <button
              type="button"
              onClick={closeMenu}
              aria-label="Close navigation menu"
              className="inline-flex size-10 items-center justify-center rounded-full text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-muted)]"
            >
              <i aria-hidden="true" className="fa-solid fa-xmark text-xl" />
            </button>
          </div>

          <label className="mb-6 flex items-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-3 focus-within:border-[var(--color-primary)]">
            <i
              aria-hidden="true"
              className="fa-solid fa-magnifying-glass text-base text-[var(--color-text-secondary)]"
            />
            <input
              type="search"
              name="mobile-search"
              placeholder="Search movies"
              aria-label="Search movies"
              className="min-w-0 w-full border-0 bg-transparent text-sm text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-disabled)]"
            />
          </label>

          <div className="flex flex-col">
            {navigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={closeMenu}
                className="border-b border-[var(--color-border)] py-4 text-sm font-medium text-[var(--color-text-primary)] no-underline transition-colors hover:text-[var(--color-primary)]"
              >
                {item.label}
              </Link>
            ))}
          </div>

          {audience === "guest" ? (
            <div className="mt-auto grid grid-cols-2 gap-3 border-t border-[var(--color-border)] pt-5">
              <Link
                href="/login"
                onClick={closeMenu}
                className="rounded-full border border-[var(--color-border-strong)] px-4 py-3 text-center text-sm font-semibold text-[var(--color-primary)] no-underline transition-colors hover:bg-[var(--color-surface-muted)]"
              >
                Login
              </Link>
              <Link
                href="/register"
                onClick={closeMenu}
                className="rounded-full bg-[var(--color-primary)] px-4 py-3 text-center text-sm font-semibold text-[var(--color-on-primary)] no-underline transition-colors hover:bg-[var(--color-primary-hover)]"
              >
                Register
              </Link>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}