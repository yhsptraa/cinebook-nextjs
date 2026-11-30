"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth/AuthProvider";
import { getBookingsRequest } from "@/lib/booking-client";
import type { BookingRecord } from "@/lib/booking-contracts";

function statusLabel(status: BookingRecord["status"]): string {
  return {
    pending: "Pending payment",
    confirmed: "Confirmed",
    cancelled: "Cancelled",
    expired: "Expired",
  }[status];
}

export default function HistoryPage() {
  const { status, user } = useAuth();
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loadedForUserId, setLoadedForUserId] = useState<number | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    if (status !== "authenticated" || !user) return;
    const userId = user.id;
    getBookingsRequest()
      .then((items) => {
        if (active) {
          setBookings(items);
          setError("");
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Riwayat booking tidak dapat dimuat.",
          );
        }
      })
      .finally(() => {
        if (active) setLoadedForUserId(userId);
      });

    return () => {
      active = false;
    };
  }, [status, user]);

  const loading = status === "loading" || (status === "authenticated" && loadedForUserId !== user?.id);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-6 py-12">
      <h1 className="text-3xl font-semibold text-[var(--color-text-primary)]">
        Booking History
      </h1>

      {status === "guest" ? (
        <div className="mt-8 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] p-6 text-[var(--color-text-secondary)]">
          Login to see your bookings. <Link href="/login?next=%2Fhistory" className="font-semibold text-[var(--color-primary)]">Login</Link>
        </div>
      ) : loading ? (
        <p className="mt-8 text-sm text-[var(--color-text-secondary)]">Loading bookings...</p>
      ) : error ? (
        <p role="alert" className="mt-8 text-sm text-red-600">{error}</p>
      ) : bookings.length === 0 ? (
        <p className="mt-8 text-sm text-[var(--color-text-secondary)]">You do not have any bookings yet.</p>
      ) : (
        <div className="mt-8 space-y-4">
          {bookings.map((booking) => {
            const showtime = new Date(booking.startTime);
            return (
              <article
                key={booking.bookingCode}
                className="flex flex-col gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] p-5 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
                      {booking.movieTitle}
                    </h2>
                    <span className="rounded-full bg-[var(--color-primary-soft)] px-3 py-1 text-xs font-semibold text-[var(--color-primary)]">
                      {statusLabel(booking.status)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                    {booking.cinema} · {booking.studio} · {showtime.toLocaleDateString("id-ID", { dateStyle: "medium" })} · {showtime.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}
                  </p>
                  <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                    Kursi: {booking.seats.join(", ")} · Kode: {booking.bookingCode}
                  </p>
                </div>
                <Link
                  href={`/bookings/transaction_details?id=${encodeURIComponent(booking.bookingCode)}`}
                  className="shrink-0 rounded-lg border border-[var(--color-border-strong)] px-4 py-2 text-center text-sm font-semibold text-[var(--color-primary)] transition hover:border-[var(--color-primary)]"
                >
                  View details
                </Link>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
