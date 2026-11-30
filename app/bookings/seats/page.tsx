"use client";

import { Fragment, Suspense, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

type BookingDraft = {
  scheduleId: number;
  movieId: number;
  movieTitle: string;
  moviePrice: number;
  moviePoster?: string | null;
  cinema: string;
  cinemaLocation: string;
  date: string;
  time: string;
  startTime: string;
  studio: string;
  seatIds?: number[];
  seats?: string[];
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

function subscribeBooking(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("cinebook:booking-change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("cinebook:booking-change", callback);
  };
}

function getBookingSnapshot() {
  return localStorage.getItem(STORAGE_KEY);
}

function getServerBookingSnapshot() {
  return null;
}

function SeatsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryMovieId = Number(searchParams.get("id"));
  const queryScheduleId = Number(searchParams.get("scheduleId"));
  const rawBooking = useSyncExternalStore(
    subscribeBooking,
    getBookingSnapshot,
    getServerBookingSnapshot,
  );
  const bookingData = useMemo<BookingDraft | null>(() => {
    if (!rawBooking) return null;
    try {
      const draft = JSON.parse(rawBooking) as BookingDraft;
      return draft.scheduleId === queryScheduleId && draft.movieId === queryMovieId
        ? draft
        : null;
    } catch {
      return null;
    }
  }, [rawBooking, queryMovieId, queryScheduleId]);
  const [seats, setSeats] = useState<Seat[]>([]);
  const [ticketPrice, setTicketPrice] = useState(0);
  const [manualSelection, setManualSelection] = useState<number[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadSeats() {
      if (!bookingData?.scheduleId) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");
      try {
        const response = await fetch(
          `/api/schedules/${bookingData.scheduleId}/seats`,
          { cache: "no-store" },
        );
        const payload = (await response.json()) as {
          seats?: Seat[];
          ticketPrice?: number;
          error?: string;
        };
        if (!response.ok) throw new Error(payload.error || "Seats could not be loaded.");
        if (!active) return;

        setSeats(payload.seats ?? []);
        setTicketPrice(Number(payload.ticketPrice ?? bookingData.moviePrice));
      } catch (loadError) {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Seats could not be loaded.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadSeats();
    return () => {
      active = false;
    };
  }, [bookingData]);

  const rows = useMemo(() => {
    const byRow = new Map<string, Seat[]>();
    for (const seat of seats) {
      const row = byRow.get(seat.row) ?? [];
      row.push(seat);
      byRow.set(seat.row, row);
    }
    return [...byRow.entries()].map(([row, rowSeats]) => [
      row,
      rowSeats.sort((left, right) => left.number - right.number),
    ] as const);
  }, [seats]);

  const selectedSeats = (manualSelection ?? bookingData?.seatIds ?? []).filter(
    (id) => seats.some((seat) => seat.id === id && seat.available),
  );

  const selectedLabels = selectedSeats
    .map((id) => seats.find((seat) => seat.id === id)?.label)
    .filter((label): label is string => Boolean(label));
  const totalPrice = ticketPrice * selectedSeats.length;

  function handleToggleSeat(seat: Seat) {
    if (!seat.available) return;
    setManualSelection((current) => {
      const selection = current ?? bookingData?.seatIds ?? [];
      return selection.includes(seat.id)
        ? selection.filter((id) => id !== seat.id)
        : [...selection, seat.id];
    });
  }

  function handleNext() {
    if (!bookingData || selectedSeats.length === 0) return;
    const finalDraft: BookingDraft = {
      ...bookingData,
      moviePrice: ticketPrice,
      seatIds: selectedSeats,
      seats: selectedLabels,
      totalPrice,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(finalDraft));
    window.dispatchEvent(new Event("cinebook:booking-change"));
    router.push(
      `/bookings/checkout?id=${bookingData.movieId}&scheduleId=${bookingData.scheduleId}`,
    );
  }

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center text-[var(--color-text-secondary)]">
        Loading seats...
      </div>
    );
  }

  if (!bookingData) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4 sm:px-6">
        <div className="text-center max-w-md">
          <h2 className="text-xl sm:text-2xl font-bold mb-3 text-[var(--color-text-primary)]">
            Schedule not found
          </h2>
          <p className="text-sm sm:text-base text-[var(--color-text-secondary)] mb-6">
            Select a movie and showtime before choosing seats.
          </p>
          <Link
            href={queryMovieId ? `/bookings/schedules?id=${queryMovieId}` : "/"}
            className="inline-block w-full sm:w-auto px-6 py-3 rounded-lg bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-hover)] transition"
          >
            Back to schedule
          </Link>
        </div>
      </div>
    );
  }

  const backToScheduleHref = `/bookings/schedules?id=${bookingData.movieId}`;

  return (
    <section className="max-w-4xl lg:max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-10">
      <div className="mb-4 sm:mb-6">
        <Link
          href={backToScheduleHref}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition"
        >
          <span>Back to schedule</span>
        </Link>
      </div>
      <h2 className="text-2xl sm:text-3xl font-bold mb-5 sm:mb-6 text-[var(--color-text-primary)]">
        Select an available seat
      </h2>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 sm:p-5 rounded-xl mb-6 sm:mb-8 bg-[var(--color-background)] border border-[var(--color-border)] shadow-[var(--shadow-card)]">
        <div className="min-w-0">
          <h3 id="summary-title" className="text-base sm:text-lg font-bold text-[var(--color-text-primary)]">
            {bookingData.movieTitle}
          </h3>
          <p id="summary-info" className="text-xs sm:text-sm text-[var(--color-text-secondary)]">
            {`${bookingData.cinema} · ${bookingData.studio} · ${bookingData.date} · ${bookingData.time}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-4 sm:gap-6 pt-3 sm:pt-0 border-t sm:border-t-0 border-[var(--color-border)]">
          <div>
            <p className="text-xs text-[var(--color-text-secondary)] mb-0.5 sm:mb-1">Selected Seats</p>
            <p id="summary-seats" className="text-sm sm:text-base font-semibold text-[var(--color-text-primary)]">
              {selectedLabels.length > 0 ? selectedLabels.join(", ") : "-"}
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

      {error && <p role="alert" className="mb-5 text-sm text-red-600">{error}</p>}

      <div className="mb-6 sm:mb-8 max-w-2xl lg:max-w-3xl mx-auto">
        <div className="w-full py-2 rounded-t-xl bg-[var(--color-surface-muted)] border-b-4 border-[var(--color-border-strong)] text-center text-[11px] sm:text-xs font-semibold tracking-widest text-[var(--color-text-secondary)]">
          SCREEN
        </div>
      </div>
      <div className="overflow-x-auto pb-3 sm:pb-4 mb-5 sm:mb-6">
        {seats.length > 0 ? (
          <div
            id="seats-grid"
            className="w-fit mx-auto grid grid-cols-[repeat(6,2.25rem)_1.5rem_repeat(6,2.25rem)] sm:grid-cols-[repeat(6,2.5rem)_2rem_repeat(6,2.5rem)] md:grid-cols-[repeat(6,2.75rem)_2.5rem_repeat(6,2.75rem)] gap-1.5 sm:gap-2 items-center"
          >
            {rows.map(([row, rowSeats]) => (
              <Fragment key={row}>
                {rowSeats.map((seat, index) => {
                  const isSelected = selectedSeats.includes(seat.id);
                  return (
                    <Fragment key={seat.id}>
                      {index === 6 && (
                        <div aria-hidden="true" className="w-6 sm:w-8 md:w-10 h-9 sm:h-10 md:h-11" />
                      )}
                      <button
                        type="button"
                        disabled={!seat.available}
                        onClick={() => handleToggleSeat(seat)}
                        aria-label={`Seat ${seat.label}${seat.available ? " available" : " occupied"}`}
                        className={`w-9 h-9 sm:w-10 sm:h-10 md:w-11 md:h-11 rounded-md text-[11px] sm:text-xs font-semibold border transition ${
                          !seat.available
                            ? "bg-[var(--color-surface-muted)] text-[var(--color-text-disabled)] border-[var(--color-border)] cursor-not-allowed"
                            : isSelected
                              ? "bg-[var(--color-primary)] text-[var(--color-on-primary)] border-[var(--color-primary)]"
                              : "bg-[var(--color-background)] text-[var(--color-text-primary)] border-[var(--color-border-strong)] hover:border-[var(--color-primary)]"
                        }`}
                      >
                        {seat.label}
                      </button>
                    </Fragment>
                  );
                })}
              </Fragment>
            ))}
          </div>
        ) : (
          <p className="py-8 text-center text-sm text-[var(--color-text-secondary)]">
            No seats are configured for this studio yet.
          </p>
        )}
      </div>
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
      <button
        id="next-checkout-btn"
        type="button"
        disabled={selectedSeats.length === 0 || Boolean(error)}
        onClick={handleNext}
        className="w-full py-3.5 sm:py-4 text-sm sm:text-base rounded-lg font-semibold transition bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-hover)] disabled:bg-[var(--color-surface-muted)] disabled:text-[var(--color-text-disabled)] disabled:cursor-not-allowed"
      >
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
      }
    >
      <SeatsContent />
    </Suspense>
  );
}
