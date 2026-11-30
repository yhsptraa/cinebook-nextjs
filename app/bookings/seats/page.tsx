"use client";
import { Suspense, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

type BookingData = {
  movieId: number;
  movieTitle: string;
  moviePrice: number;
  moviePoster?: string;
  scheduleId?: number;
  date: string;
  dateKey?: string;
  studio: string;
  time: string;
  seats?: string[];
  seatIds?: number[];
  totalPrice?: number;
};

type Seat = {
    id: number;
    label: string;
    row: string;
    number: number;
    available: boolean;
};

const STORAGE_KEY = "cinebook_booking";

function subscribe(callback: () => void) {
    window.addEventListener("storage", callback);
    return () => window.removeEventListener("storage", callback);
}

function getSnapshot() {
    return localStorage.getItem(STORAGE_KEY);
}

function getServerSnapshot() {
    return null;
}

function SeatsContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const queryMovieId = Number(searchParams.get("id"));
    const rawBooking = useSyncExternalStore(
        subscribe,
        getSnapshot,
        getServerSnapshot
    );

    const bookingData = useMemo<BookingData | null>(() => {
        if (!rawBooking) return null;
        try {
            return JSON.parse(rawBooking) as BookingData;
        } catch {
            return null;
        }
    }, [rawBooking]);

    const scheduleId = bookingData?.scheduleId;

    const [apiSeats, setApiSeats] = useState<Seat[]>([]);
    const [apiTicketPrice, setApiTicketPrice] = useState<number | null>(null);
    const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!scheduleId) {
            queueMicrotask(() => {
                setIsLoading(false);
                setError("Schedule ID not found. Please select a schedule again.");
            });
            return;
        }

        const controller = new AbortController();

        async function fetchSeats() {
            try {
                const response = await fetch(
                    `/api/schedules/${scheduleId}/seats`,
                    { signal: controller.signal }
                );

                if (!response.ok) {
                    throw new Error("Failed to load seats.");
                }

                const data = await response.json();

                if (!controller.signal.aborted) {
                    setError("");
                    setApiSeats(data.seats);
                    setApiTicketPrice(data.ticketPrice);
                }
            } catch (error) {
                if (error instanceof Error && error.name === "AbortError") {
                    return;
                }

                if (!controller.signal.aborted) {
                    setError("Unable to load seats. Please try again.");
                }
            } finally {
                if (!controller.signal.aborted) {
                    setIsLoading(false);
                }
            }
        }

        fetchSeats();

        return () => controller.abort();
    }, [scheduleId]);

    const seatRows = useMemo(() => {
        const rows = new Map<string, Seat[]>();

        apiSeats.forEach((seat) => {
            if (!rows.has(seat.row)) {
                rows.set(seat.row, []);
            }

            rows.get(seat.row)?.push(seat);
        });

        return Array.from(rows.entries());
    }, [apiSeats]);

    const handleToggleSeat = (seatId: string) => {
        const seat = apiSeats.find((item) => item.label === seatId);

        if (!seat || !seat.available) return;

        setSelectedSeats((prev) =>
            prev.includes(seatId)
                ? prev.filter((id) => id !== seatId)
                : [...prev, seatId]
        );
    };

    const ticketPrice = apiTicketPrice ?? bookingData?.moviePrice ?? 50000;

    const totalPrice = bookingData
        ? selectedSeats.length * ticketPrice
        : 0;

    const handleNext = () => {
        if (!bookingData || selectedSeats.length === 0) return;

        const selectedSeatIds = apiSeats
            .filter((seat) => selectedSeats.includes(seat.label))
            .map((seat) => seat.id);

        const finalBooking: BookingData = {
            ...bookingData,
            moviePrice: ticketPrice,
            seats: selectedSeats,
            seatIds: selectedSeatIds,
            totalPrice,
        };

        localStorage.setItem("cinebook_booking", JSON.stringify(finalBooking));

        const targetId = bookingData.movieId || queryMovieId || "";
        router.push(
            targetId ? `/bookings/checkout?id=${targetId}` : "/bookings/checkout"
        );
    };

    if (!bookingData) {
        return (
            <div className="min-h-[70vh] flex items-center justify-center px-4 sm:px-6">
                <div className="text-center max-w-md">
                <h2 className="text-xl sm:text-2xl font-bold mb-3 text-[var(--color-text-primary)]">
                    Schedule not found
                </h2>
                <p className="text-sm sm:text-base text-[var(--color-text-secondary)] mb-6">
                    Schedule data not found. Please select a movie and schedule again
                </p>
                <Link
                    href={queryMovieId ? `/bookings/schedules?id=${queryMovieId}` : "/"}
                    className="inline-block w-full sm:w-auto px-6 py-3 rounded-lg bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-hover)] transition">
                    Back to schedule
                </Link>
                </div>
            </div>
        );
    }

    const backToScheduleHref = bookingData.movieId
        ? `/bookings/schedules?id=${bookingData.movieId}`
        : queryMovieId
        ? `/bookings/schedules?id=${queryMovieId}`
        : "/";

    return (
        <section className="max-w-4xl lg:max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-10">
            <div className="mb-4 sm:mb-6">
                <Link
                    href={backToScheduleHref}
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition">
                    <span>Back to schedule</span>
                </Link>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold mb-5 sm:mb-6 text-[var(--color-text-primary)]">
                Select an available seat
            </h2>
            {/* Booking Summary Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 sm:p-5 rounded-xl mb-6 sm:mb-8 bg-[var(--color-background)] border border-[var(--color-border)] shadow-[var(--shadow-card)]">
                <div className="min-w-0">
                    <h3 id="summary-title" className="text-base sm:text-lg font-bold text-[var(--color-text-primary)]">
                    {bookingData.movieTitle}
                    </h3>
                    <p id="summary-info" className="text-xs sm:text-sm text-[var(--color-text-secondary)]">
                    {`${bookingData.studio}   ${bookingData.date}   ${bookingData.time}`}
                    </p>
                </div>
                <div className="flex flex-wrap items-center justify-between sm:justify-end gap-4 sm:gap-6 pt-3 sm:pt-0 border-t sm:border-t-0 border-[var(--color-border)]">
                    <div>
                        <p className="text-xs text-[var(--color-text-secondary)] mb-0.5 sm:mb-1">Selected Seats</p>
                        <p id="summary-seats" className="text-sm sm:text-base font-semibold text-[var(--color-text-primary)]">
                            {selectedSeats.length > 0 ? selectedSeats.join(", ") : "-"}
                        </p>
                    </div>
                    <div className="text-right sm:text-left">
                        <p className="text-xs text-[var(--color-text-secondary)] mb-0.5 sm:mb-1">Total Price</p>
                        <p id="summary-total-price" className="font-bold text-sm sm:text-base text-[var(--color-primary)]">
                            Rp {totalPrice.toLocaleString("id-ID")}
                        </p>
                    </div>
                </div>
            </div>
            {/* Screen */}
            <div className="mb-6 sm:mb-8 max-w-2xl lg:max-w-3xl mx-auto">
                <div className="w-full py-2 rounded-t-xl bg-[var(--color-surface-muted)] border-b-4 border-[var(--color-border-strong)] text-center text-[11px] sm:text-xs font-semibold tracking-widest text-[var(--color-text-secondary)]">
                SCREEN
                </div>
            </div>

            {isLoading && (
                <p className="text-sm text-center text-[var(--color-text-secondary)] mb-5">
                    Loading seats...
                </p>
            )}

            {!isLoading && error && (
                <p className="text-sm text-center text-red-500 mb-5">
                    {error}
                </p>
            )}

            {!isLoading && !error && apiSeats.length === 0 && (
                <p className="text-sm text-center text-[var(--color-text-secondary)] mb-5">
                    No seats available for this schedule.
                </p>
            )}

            {/* Seats Grid */}
            <div className="overflow-x-auto pb-3 sm:pb-4 mb-5 sm:mb-6">
                <div
                    id="seats-grid"
                    className="w-fit mx-auto grid grid-cols-[repeat(6,2.25rem)_1.5rem_repeat(6,2.25rem)] sm:grid-cols-[repeat(6,2.5rem)_2rem_repeat(6,2.5rem)] md:grid-cols-[repeat(6,2.75rem)_2.5rem_repeat(6,2.75rem)] gap-1.5 sm:gap-2 items-center">
                    {seatRows.map(([row, rowSeats]) =>
                        rowSeats.map((seat, index) => {
                        const seatId = seat.label;
                        const isOccupied = !seat.available;
                        const isSelected = selectedSeats.includes(seatId);
                        const seatButton = (
                            <button
                                key={seat.id}
                                type="button"
                                disabled={isOccupied || isLoading || !!error}
                                onClick={() => handleToggleSeat(seatId)}
                                className={`w-9 h-9 sm:w-10 sm:h-10 md:w-11 md:h-11 rounded-md text-[11px] sm:text-xs font-semibold border transition ${
                                    isOccupied
                                    ? "bg-[var(--color-surface-muted)] text-[var(--color-text-disabled)] border-[var(--color-border)] cursor-not-allowed"
                                    : isSelected
                                    ? "bg-[var(--color-primary)] text-[var(--color-on-primary)] border-[var(--color-primary)]"
                                    : "bg-[var(--color-background)] text-[var(--color-text-primary)] border-[var(--color-border-strong)] hover:border-[var(--color-primary)]"
                                }`}>
                                {seatId}
                            </button>
                        );

                        if (index === 6) {
                            return (
                                <div key={`aisle-and-${seat.id}`} className="contents">
                                <div aria-hidden="true" className="w-6 sm:w-8 md:w-10 h-9 sm:h-10 md:h-11" />
                                {seatButton}
                                </div>
                            );
                        }

                        return seatButton;
                        })
                    )}
                </div>
            </div>
            {/* Legend */}
            <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 text-xs text-[var(--color-text-secondary)] mb-6 sm:mb-8">
                <div className="flex items-center gap-2">
                    <span className="w-4 h-4 rounded border border-[var(--color-border-strong)] bg-[var(--color-background)] inline-block" />
                    <span>Available</span>
                </div>
                <div className="flex items-center gap-2">
                    <span className="w-4 h-4 rounded bg-[var(--color-primary)] inline-block" />
                    <span>Selected</span>
                </div>
                <div className="flex items-center gap-2">
                    <span className="w-4 h-4 rounded border border-[var(--color-border)] bg-[var(--color-surface-muted)] inline-block" />
                    <span>Occupied</span>
                </div>
            </div>
            {/* Proceed Button */}
            <button
                id="next-checkout-btn"
                type="button"
                disabled={selectedSeats.length === 0 || isLoading || !!error}
                onClick={handleNext}
                className="w-full py-3.5 sm:py-4 text-sm sm:text-base rounded-lg font-semibold transition bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-hover)] disabled:bg-[var(--color-surface-muted)] disabled:text-[var(--color-text-disabled)] disabled:cursor-not-allowed">
                Proceed to checkout
            </button>
        </section>
    );
}

export default function SeatsPage() {
    return (
        <Suspense
            fallback={
                <div className="min-h-[70vh] flex items-center justify-center text-[var(--color-text-secondary)]">
                    Loading...
                </div>
            }>
            <SeatsContent />
        </Suspense>
    );
}