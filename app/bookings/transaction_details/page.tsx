"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { getBookingRequest } from "@/lib/booking-client";
import type { BookingRecord } from "@/lib/booking-contracts";

type TransactionRecord = BookingRecord;

function TransactionDetailsContent() {
  const searchParams = useSearchParams();
  const queryTrxId = searchParams.get("id");

  const [loadedCode, setLoadedCode] = useState<string | null>(null);
  const [transaction, setTransaction] = useState<TransactionRecord | null>(
    null
  );
  const [loadError, setLoadError] = useState("");
  const [popupMessage, setPopupMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    if (!queryTrxId) {
      return () => {
        active = false;
      };
    }

    getBookingRequest(queryTrxId)
      .then((booking) => {
        if (active) {
          setTransaction(booking);
          setLoadError("");
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(
            error instanceof Error ? error.message : "Booking tidak dapat dimuat.",
          );
        }
      })
      .finally(() => {
        if (active) setLoadedCode(queryTrxId);
      });

    return () => {
      active = false;
    };
  }, [queryTrxId]);

  const showPopup = (message: string) => {
    setPopupMessage(message);
    window.setTimeout(() => {
      setPopupMessage((prev) => (prev === message ? null : prev));
    }, 2500);
  };

  const handleCopyCode = async () => {
    if (!transaction) return;
    try {
      await navigator.clipboard.writeText(transaction.bookingCode);
      showPopup(`Booking code ${transaction.bookingCode} copied`);
    } catch {
      showPopup(`Booking code: ${transaction.bookingCode}`);
    }
  };

  const isLoading = Boolean(queryTrxId) && loadedCode !== queryTrxId;
  if (isLoading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center text-[var(--color-text-secondary)]">
        Loading...
      </div>
    );
  }

  if (!transaction) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4 sm:px-6">
        <div className="text-center max-w-md p-6 rounded-xl bg-[var(--color-background)] border border-[var(--color-border)] shadow-[var(--shadow-card)]">
          <h2 className="text-xl sm:text-2xl font-bold mb-3 text-[var(--color-text-primary)]">
            Booking not found
          </h2>
          <p className="text-sm sm:text-base text-[var(--color-text-secondary)] mb-6">
            {loadError || (queryTrxId ? "No booking was found for this account." : "Booking code tidak ditemukan.")}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/history"
              className="w-full sm:w-auto px-6 py-3 rounded-lg font-semibold bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-hover)] transition"
            >
              Booking history
            </Link>
            <Link
              href="/"
              className="w-full sm:w-auto px-6 py-3 rounded-lg font-semibold border border-[var(--color-border)] text-[var(--color-text-primary)] hover:border-[var(--color-border-strong)] transition"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const posterSrc = transaction.moviePoster
    ? transaction.moviePoster.startsWith("/")
      ? transaction.moviePoster
      : `/${transaction.moviePoster.replace(/^assets\//, "")}`
    : "";

  const formattedDateTime = transaction.createdAt
    ? new Date(transaction.createdAt).toLocaleString("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "-";
  const showtime = new Date(transaction.startTime);
  const statusLabel = {
    pending: "Pending payment",
    confirmed: "Confirmed",
    cancelled: "Cancelled",
    expired: "Expired",
  }[transaction.status];

  return (
    <section className="max-w-3xl lg:max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-10">
      <div className="mb-4 sm:mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition"
        >
          <span>Back to Home</span>
        </Link>
      </div>

      <div className="p-5 sm:p-6 lg:p-8 rounded-xl bg-[var(--color-background)] border border-[var(--color-border)] shadow-[var(--shadow-card)]">
        {/* Top Status & Transaction ID */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-5 border-b border-[var(--color-border)]">
          <div>
            <p className="text-xs text-[var(--color-text-secondary)] mb-1">Transaction details</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[var(--color-text-primary)]">
              {transaction.status === "confirmed" ? "Booking confirmed" : "Booking saved"}
            </h2>
          </div>
          <span className="w-fit px-3 py-1 rounded-full text-xs font-semibold bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
            {statusLabel}
          </span>
        </div>

        {/* Transaction Code Box */}
        <div className="mt-5 p-3.5 sm:p-4 rounded-lg bg-[var(--color-surface-muted)] border border-[var(--color-border)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-[var(--color-text-secondary)]">Booking Code</p>
            <p className="text-sm sm:text-base font-bold text-[var(--color-text-primary)] break-all">
              {transaction.bookingCode}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyCode}
            className="w-full sm:w-auto px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-[var(--color-background)] text-[var(--color-primary)] border border-[var(--color-border)] hover:border-[var(--color-primary)] transition shrink-0"
          >
            Copy code
          </button>
        </div>

        {/* Movie & Schedule Summary */}
        <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5">
          {posterSrc ? (
            <img
              src={posterSrc}
              alt={transaction.movieTitle}
              className="w-24 h-36 sm:w-28 sm:h-40 object-cover rounded-lg shrink-0"
            />
          ) : (
            <div className="w-24 h-36 sm:w-28 sm:h-40 rounded-lg bg-[var(--color-surface-muted)] border border-[var(--color-border)] flex items-center justify-center text-xs text-[var(--color-text-secondary)] shrink-0">
              No Poster
            </div>
          )}

          <div className="min-w-0 space-y-1.5">
            <h3 className="text-lg sm:text-xl font-bold text-[var(--color-text-primary)]">
              {transaction.movieTitle}
            </h3>
            <p className="text-xs sm:text-sm text-[var(--color-text-secondary)]">
              {`${transaction.cinema} • ${transaction.studio}`}
            </p>
            <p className="text-xs sm:text-sm text-[var(--color-text-secondary)]">
              {`${showtime.toLocaleDateString("id-ID", { dateStyle: "medium" })} • ${showtime.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}`}
            </p>
            <p className="text-xs sm:text-sm font-semibold text-[var(--color-text-primary)]">
              {`Seats: ${Array.isArray(transaction.seats) ? transaction.seats.join(", ") : "-"}`}
            </p>
          </div>
        </div>

        <hr className="my-6 border-[var(--color-border)]" />

        {/* Payment & Price Breakdown */}
        <div className="space-y-3 text-sm sm:text-base mb-7">
          <div className="flex items-center justify-between text-[var(--color-text-secondary)]">
            <span>Payment method</span>
            <span className="font-medium text-[var(--color-text-primary)]">
              {transaction.paymentMethod || "QRIS"}
            </span>
          </div>
          <div className="flex items-center justify-between text-[var(--color-text-secondary)]">
            <span>Booking created</span>
            <span className="font-medium text-[var(--color-text-primary)]">
              {formattedDateTime}
            </span>
          </div>
          <div className="flex items-center justify-between text-[var(--color-text-secondary)]">
            <span>
              Ticket price ({Array.isArray(transaction.seats) ? transaction.seats.length : 0}x)
            </span>
            <span className="font-medium text-[var(--color-text-primary)]">
              Rp {(transaction.ticketPrice || 0).toLocaleString("id-ID")}
            </span>
          </div>
          <div className="flex items-center justify-between text-[var(--color-text-secondary)]">
            <span>Service fee</span>
            <span className="font-medium text-[var(--color-text-primary)]">
              Rp {(transaction.serviceFee || 0).toLocaleString("id-ID")}
            </span>
          </div>
          <div className="flex items-center justify-between pt-3 border-t border-[var(--color-border)] text-base sm:text-lg font-bold text-[var(--color-text-primary)]">
            <span>Total due</span>
            <span className="text-[var(--color-primary)]">
              Rp {(transaction.grandTotal || 0).toLocaleString("id-ID")}
            </span>
          </div>
        </div>

        {/* Navigation Actions */}
        <div className="flex flex-col sm:flex-row gap-3">
          <Link
            href="/history"
            className="w-full sm:flex-1 py-3.5 sm:py-4 text-center text-sm sm:text-base rounded-lg font-semibold transition bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-hover)]"
          >
            View booking history
          </Link>
          <Link
            href="/"
            className="w-full sm:w-auto px-6 py-3.5 sm:py-4 text-center text-sm sm:text-base rounded-lg font-semibold transition bg-[var(--color-background)] text-[var(--color-text-primary)] border border-[var(--color-border)] hover:border-[var(--color-border-strong)]"
          >
            Back to Home
          </Link>
        </div>
      </div>

      {/* Pop-up Notification */}
      {popupMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 max-w-xs sm:max-w-sm px-4 py-3 rounded-xl bg-[var(--color-text-primary)] text-[var(--color-on-primary)] text-xs sm:text-sm font-medium shadow-[0_0.35em_1.25em_rgba(75,37,46,0.25)] border border-[var(--color-accent)]/40"
        >
          {popupMessage}
        </div>
      )}
    </section>
  );
}

export default function TransactionDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[70vh] flex items-center justify-center text-[var(--color-text-secondary)]">
          Loading...
        </div>
      }
    >
      <TransactionDetailsContent />
    </Suspense>
  );
}
