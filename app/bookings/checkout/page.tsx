"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/components/auth/AuthProvider";
import { createBookingRequest } from "@/lib/booking-client";
import { HOLD_MINUTES, SERVICE_FEE } from "@/lib/booking-config";

type BookingData = {
  scheduleId: number;
  movieId: number;
  movieTitle: string;
  moviePrice: number;
  moviePoster?: string | null;
  cinema?: string;
  cinemaLocation?: string;
  startTime: string;
  date: string;
  studio: string;
  time: string;
  seats: string[];
  seatIds: number[];
  totalPrice?: number;
};
const STORAGE_KEY = "cinebook_booking";

function CheckoutContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const queryScheduleId = Number(searchParams.get("scheduleId"));
    const { status } = useAuth();
    const [checkedStorage, setCheckedStorage] = useState(false);
    const [bookingData, setBookingData] = useState<BookingData | null>(null);
    const [paymentMethod, setPaymentMethod] = useState<"QRIS" | "Transfer Bank">("QRIS");
    const [submitting, setSubmitting] = useState(false);
    const [serverError, setServerError] = useState("");
    useEffect(() => {
        queueMicrotask(() => {
            try {
                const rawBooking = localStorage.getItem(STORAGE_KEY);
                const parsedBooking: BookingData | null = rawBooking
                ? JSON.parse(rawBooking)
                : null;
                setBookingData(
                    parsedBooking?.scheduleId === queryScheduleId
                        ? parsedBooking
                        : null,
                );
            } catch {
                setBookingData(null);
            } finally {
                setCheckedStorage(true);
            }
        });
    }, [queryScheduleId]);
    if (!checkedStorage) {
        return (
        <div className="min-h-[70vh] flex items-center justify-center text-[var(--color-text-secondary)]">
            Loading...
        </div>
        );
    }
    if (
        !bookingData ||
        !Array.isArray(bookingData.seats) ||
        bookingData.seats.length === 0 ||
        !Array.isArray(bookingData.seatIds) ||
        bookingData.seatIds.length === 0
    ) {
        return (
            <div className="min-h-[70vh] flex items-center justify-center px-4 sm:px-6">
                <div className="text-center max-w-md p-6 rounded-xl bg-[var(--color-background)] border border-[var(--color-border)] shadow-[var(--shadow-card)]">
                    <h2 className="text-xl sm:text-2xl font-bold mb-3 text-[var(--color-text-primary)]">
                        Booking data not found
                    </h2>
                    <p className="text-sm sm:text-base text-[var(--color-text-secondary)] mb-6">
                        Booking data not found. Please select the movie and seats again
                    </p>
                    <Link
                        href="/"
                        className="inline-block w-full sm:w-auto px-6 py-3 rounded-lg font-semibold bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-hover)] transition">
                        Back to Home
                    </Link>
                </div>
            </div>
        );
    }

    const backToSeatsHref = `/bookings/seats?id=${bookingData.movieId}&scheduleId=${bookingData.scheduleId}`;
    const ticketCount = bookingData?.seats?.length || 0;
    const ticketPrice = bookingData.moviePrice;
    const subtotal = ticketCount * ticketPrice;
    const grandTotal = subtotal + SERVICE_FEE;
    const posterSrc = bookingData?.moviePoster
        ? bookingData.moviePoster.startsWith("/")
            ? bookingData.moviePoster
            : `/${bookingData.moviePoster.replace(/^assets\//, "")}`
        : "";
    const handleConfirmPayment = async () => {
        if (!bookingData || submitting) return;
        if (status !== "authenticated") {
            router.push(
                `/login?next=${encodeURIComponent(`/bookings/checkout?id=${bookingData.movieId}&scheduleId=${bookingData.scheduleId}`)}`,
            );
            return;
        }

        setSubmitting(true);
        setServerError("");
        try {
            const booking = await createBookingRequest({
                scheduleId: bookingData.scheduleId,
                seatIds: bookingData.seatIds,
                paymentMethod,
            });
            localStorage.removeItem(STORAGE_KEY);
            router.push(
                `/bookings/transaction_details?id=${encodeURIComponent(booking.bookingCode)}`,
            );
        } catch (error) {
            setServerError(
                error instanceof Error ? error.message : "Booking gagal diproses.",
            );
        } finally {
            setSubmitting(false);
        }
    };
    return (
        <section className="max-w-3xl lg:max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-10">
            <div className="mb-4 sm:mb-6">
                <Link
                    href={backToSeatsHref}
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition">
                    <span>Back to seats</span>
                </Link>
            </div>
            <div className="p-5 sm:p-6 lg:p-8 rounded-xl bg-[var(--color-background)] border border-[var(--color-border)] shadow-[var(--shadow-card)]">
                {/* Header */}
                <div className="mb-6">
                    <h2 className="text-2xl sm:text-3xl font-bold text-[var(--color-text-primary)]">
                        Checkout booking
                    </h2>
                </div>
                {/* Movie Summary */}
                {bookingData && (
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5">
                    {posterSrc ? (
                        <img
                            id="checkout-poster"
                            src={posterSrc}
                            alt={bookingData.movieTitle || "Poster"}
                            className="w-24 h-36 sm:w-28 sm:h-40 object-cover rounded-lg shrink-0"
                        />
                    ) : (
                        <div className="w-24 h-36 sm:w-28 sm:h-40 rounded-lg bg-[var(--color-surface-muted)] border border-[var(--color-border)] flex items-center justify-center text-xs text-[var(--color-text-secondary)] shrink-0">
                            No Poster
                        </div>
                    )}
                    <div className="min-w-0">
                        <h3
                            id="checkout-title"
                            className="text-lg sm:text-xl font-bold mb-1.5 text-[var(--color-text-primary)]">
                            {bookingData.movieTitle}
                        </h3>
                        <p
                            id="checkout-schedule"
                            className="text-xs sm:text-sm mb-1.5 text-[var(--color-text-secondary)]">
                            {`${bookingData.studio}   ${bookingData.date}   ${bookingData.time}`}
                        </p>
                        <p
                            id="checkout-seats"
                            className="text-xs sm:text-sm font-medium text-[var(--color-text-primary)]">
                            {`Seats: ${bookingData.seats.join(", ")}`}
                        </p>
                    </div>
                </div>
                )}
                <hr className="my-6 border-[var(--color-border)]" />
                {/* Price Details */}
                <div className="space-y-3 text-sm sm:text-base mb-6">
                    <div className="flex items-center justify-between text-[var(--color-text-secondary)]">
                        <span>
                            Ticket price (<span id="ticket-count">{ticketCount}</span>x)
                        </span>
                        <span id="subtotal-price" className="font-medium text-[var(--color-text-primary)]">
                            Rp {subtotal.toLocaleString("id-ID")}
                        </span>
                    </div>
                    <div className="flex items-center justify-between text-[var(--color-text-secondary)]">
                        <span>Service fee</span>
                        <span id="service-fee" className="font-medium text-[var(--color-text-primary)]">
                            Rp {SERVICE_FEE.toLocaleString("id-ID")}
                        </span>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-[var(--color-border)] text-base sm:text-lg font-bold text-[var(--color-text-primary)]">
                        <span>Total payment</span>
                        <span id="grand-total" className="text-[var(--color-primary)]">
                            Rp {grandTotal.toLocaleString("id-ID")}
                        </span>
                    </div>
                </div>
                {/* Payment Method */}
                <div className="mb-7 sm:mb-8">
                    <h4 className="text-sm sm:text-base font-semibold mb-3 text-[var(--color-text-primary)]">
                        Payment method
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {(["QRIS", "Transfer Bank"] as const).map((method) => {
                            const active = paymentMethod === method;
                            return (
                                <label
                                key={method}
                                className={`flex items-center gap-3 p-3.5 rounded-lg border cursor-pointer transition ${
                                    active
                                    ? "bg-[var(--color-primary-soft)]/40 border-[var(--color-primary)] text-[var(--color-text-primary)]"
                                    : "bg-[var(--color-background)] border-[var(--color-border)] text-[var(--color-text-primary)] hover:border-[var(--color-border-strong)]"
                                }`}>
                                <input
                                    type="radio"
                                    name="payment"
                                    value={method}
                                    checked={active}
                                    onChange={() => setPaymentMethod(method)}
                                    className="accent-[var(--color-primary)]"
                                />
                                <span className="text-sm sm:text-base font-medium">
                                    {method}
                                </span>
                                </label>
                            );
                        })}
                    </div>
                </div>
                <p className="mb-4 text-xs text-[var(--color-text-secondary)]">
                    This creates a pending booking and holds the selected seats for {HOLD_MINUTES} minutes. Payment is not processed yet.
                </p>
                {serverError && (
                    <p role="alert" className="mb-4 rounded-lg border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-600">
                        {serverError}
                    </p>
                )}
                <button
                    id="pay-button"
                    type="button"
                    disabled={submitting || status === "loading"}
                    onClick={handleConfirmPayment}
                    className="w-full py-3.5 sm:py-4 text-sm sm:text-base rounded-lg font-semibold transition bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-hover)] disabled:bg-[var(--color-surface-muted)] disabled:text-[var(--color-text-disabled)] disabled:cursor-not-allowed">
                    {submitting
                        ? "Saving booking..."
                        : status === "authenticated"
                            ? "Create booking"
                            : "Login to continue"}
                </button>
            </div>
        </section>
    );
}

export default function CheckoutPage() {
  return (
    <Suspense
        fallback={
            <div className="min-h-[70vh] flex items-center justify-center text-[var(--color-text-secondary)]">
                Loading...
            </div>
        }>
        <CheckoutContent />
    </Suspense>
  );
}
