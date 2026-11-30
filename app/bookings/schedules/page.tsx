"use client";
import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { movieData } from "@/data/movies";

type Movie = {
  id: number;
  title: string;
  poster: string;
  format: string;
  rating: string;
  duration: string;
  synopsis: string;
  price?: number;
  studio?: string;
};

type Showtime = {
    id: number;
    startTime: string;
    endTime: string;
    time: string;
    dateKey: string;
    dateLabel: string;
    studio: string;
    ticketPrice: number;
    status: string;
};

function getDateKey(date: string) {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Jakarta",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(new Date(date));

    const year = parts.find((part) => part.type === "year")?.value;
    const month = parts.find((part) => part.type === "month")?.value;
    const day = parts.find((part) => part.type === "day")?.value;

    return `${year}-${month}-${day}`;
}

function getDateLabel(date: string) {
    return new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Jakarta",
        day: "2-digit",
        month: "short",
    }).format(new Date(date));
}

function getTime(date: string) {
    return new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Jakarta",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
    }).format(new Date(date));
}

function ScheduleContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const movieId = Number(searchParams.get("id"));

    const allMovies: Movie[] = [
        ...(movieData?.trending || []),
        ...(movieData?.nowPlaying || []),
        ...(movieData?.comingSoon || []),
    ];

    const selectedMovie = allMovies.find(
        (movie) => movie.id === movieId
    );

    const [schedules, setSchedules] = useState<Showtime[]>([]);
    const [selectedDate, setSelectedDate] = useState("");
    const [selectedTime, setSelectedTime] =
        useState<Showtime | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!movieId || !selectedMovie) {
            queueMicrotask(() => {
                setIsLoading(false);
            });
            return;
        }

        const controller = new AbortController();

        async function fetchSchedules() {
            try {
                const response = await fetch(
                    `/api/schedules?movieId=${movieId}`,
                    { signal: controller.signal }
                );

                if (!response.ok) {
                    throw new Error("Failed to load schedules.");
                }

                const data = await response.json();

                const formattedSchedules: Showtime[] =
                    data.schedules.map((item: {
                        id: number;
                        startTime: string;
                        endTime: string;
                        ticketPrice: number;
                        status: string;
                        studio: {
                            name: string;
                        };
                    }) => ({
                        id: item.id,
                        startTime: item.startTime,
                        endTime: item.endTime,
                        time: getTime(item.startTime),
                        dateKey: getDateKey(item.startTime),
                        dateLabel: getDateLabel(item.startTime),
                        studio: item.studio.name,
                        ticketPrice: item.ticketPrice,
                        status: item.status,
                    }));

                if (!controller.signal.aborted) {
                    setError("");
                    setSchedules(formattedSchedules);
                }
            } catch (error) {
                if (error instanceof Error && error.name === "AbortError") {
                    return;
                }

                if (!controller.signal.aborted) {
                    setError("Unable to load schedules. Please try again.");
                }
            } finally {
                if (!controller.signal.aborted) {
                    setIsLoading(false);
                }
            }
        }

        fetchSchedules();

        return () => controller.abort();
    }, [movieId, selectedMovie]);

    const dates = Array.from(
        new Map(
            schedules.map((item) => [
                item.dateKey,
                item.dateLabel,
            ])
        ),
        ([dateKey, dateLabel]) => ({ dateKey, dateLabel })
    );

    const showtimes = schedules.filter(
        (item) => item.dateKey === selectedDate
    );

    const price = selectedTime?.ticketPrice ?? schedules[0]?.ticketPrice ?? 50000;

    const handleNext = () => {
        if (!selectedMovie || !selectedDate || !selectedTime) {
            return;
        }

        const bookingData = {
            movieId: selectedMovie.id,
            movieTitle: selectedMovie.title,
            moviePrice: selectedTime.ticketPrice,
            moviePoster: selectedMovie.poster,
            scheduleId: selectedTime.id,
            date: selectedTime.dateLabel,
            dateKey: selectedTime.dateKey,
            studio: selectedTime.studio,
            time: selectedTime.time,
        };

        localStorage.setItem(
            "cinebook_booking",
            JSON.stringify(bookingData)
        );
        router.push(`/bookings/seats?id=${selectedMovie.id}`);
    };

    if (!selectedMovie) {
        return (
            <div className="min-h-[70vh] flex items-center justify-center px-4 sm:px-6">
                <div className="text-center max-w-md">
                    <h2 className="text-xl sm:text-2xl font-bold mb-3 text-[var(--color-text-primary)]">
                        Movie not found
                    </h2>
                    <p className="text-sm sm:text-base text-[var(--color-text-secondary)] mb-6">
                        The movie you are looking for is unavailable.
                    </p>
                    <Link
                        href="/"
                        className="inline-block w-full sm:w-auto px-6 py-3 rounded-lg bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-hover)] transition">
                        Back to Home
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <section className="max-w-3xl lg:max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-10">
            {/* Title */}
            <h2 className="text-2xl sm:text-3xl font-bold mb-6 sm:mb-8 text-[var(--color-text-primary)]">
                Select schedule
            </h2>
            {/* Movie Summary Card */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5 p-4 sm:p-5 rounded-xl mb-8 sm:mb-10 bg-[var(--color-background)] border border-[var(--color-border)] shadow-[var(--shadow-card)]">
                <img
                    id="movie-poster"
                    src={`/${selectedMovie.poster.replace(/^assets\//, "").replace(/^\/+/, "")}`}
                    alt={selectedMovie.title}
                    className="w-24 h-36 sm:w-28 sm:h-40 object-cover rounded-lg shrink-0"
                />
                <div className="min-w-0">
                    <h3
                        id="movie-title"
                        className="text-lg sm:text-xl font-bold mb-2 text-[var(--color-text-primary)]">
                        {selectedMovie.title}
                    </h3>
                    <p
                        id="movie-genre"
                        className="text-xs sm:text-sm mb-3 text-[var(--color-text-secondary)]">
                        {selectedMovie.rating || "R13+"}
                        {" • "}
                        {selectedMovie.duration || "120 min"}
                    </p>
                    <p className="text-xs sm:text-sm text-[var(--color-text-primary)]">
                        Price:{" "}
                        <span
                            id="movie-price"
                            className="font-semibold">
                            Rp {price.toLocaleString("id-ID")}
                        </span>
                        {" / ticket"}
                    </p>
                </div>
            </div>
            {/* Select Date */}
            <div className="mb-7 sm:mb-8">
                <p className="text-sm sm:text-base font-semibold mb-3 sm:mb-4 text-[var(--color-text-primary)]">
                    Select date
                </p>
                <div
                    id="date-list"
                    className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2.5 sm:gap-3">
                    {dates.map((date) => (
                        <button
                            key={date.dateKey}
                            type="button"
                            className={`px-4 sm:px-5 py-2.5 sm:py-3 text-sm sm:text-base rounded-lg border transition ${
                                selectedDate === date.dateKey
                                    ? "bg-[var(--color-primary)] text-[var(--color-on-primary)] border-[var(--color-primary)]"
                                    : "bg-[var(--color-background)] text-[var(--color-text-primary)] border-[var(--color-border)] hover:border-[var(--color-border-strong)]"
                            }`}
                            onClick={() => {
                                setSelectedDate(date.dateKey);
                                setSelectedTime(null);
                            }}>
                            {date.dateLabel}
                        </button>
                    ))}
                </div>
            </div>
            {/* Select Showtime */}
            <div className="mb-8 sm:mb-10">
                <p className="text-sm sm:text-base font-semibold mb-3 sm:mb-4 text-[var(--color-text-primary)]">
                    Select showtime
                </p>
                <div
                    id="time-list"
                    className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2.5 sm:gap-3">
                    {showtimes.map((item) => (
                        <button
                            key={item.id}
                            type="button"
                            disabled={item.status !== "available"}
                            className={`sm:min-w-24 px-4 sm:px-5 py-2.5 sm:py-3 rounded-lg border transition text-left ${
                                selectedTime?.id === item.id
                                    ? "bg-[var(--color-primary)] text-[var(--color-on-primary)] border-[var(--color-primary)]"
                                    : "bg-[var(--color-background)] text-[var(--color-text-primary)] border-[var(--color-border)] hover:border-[var(--color-border-strong)]"
                            } disabled:opacity-50 disabled:cursor-not-allowed`}
                            onClick={() => setSelectedTime(item)}>
                            <span className="block text-sm sm:text-base font-semibold">
                                {item.time}
                            </span>
                            <small
                                className={`text-xs ${
                                    selectedTime?.id === item.id
                                        ? "text-[var(--color-primary-soft)]"
                                        : "text-[var(--color-text-secondary)]"
                                }`}>
                                {item.studio}
                            </small>
                        </button>
                    ))}
                </div>
            </div>

            {isLoading && (
                <p className="text-sm text-center text-[var(--color-text-secondary)] mb-5">
                    Loading schedules...
                </p>
            )}

            {!isLoading && error && (
                <p className="text-sm text-center text-red-500 mb-5">
                    {error}
                </p>
            )}

            {!isLoading && !error && schedules.length === 0 && (
                <p className="text-sm text-center text-[var(--color-text-secondary)] mb-5">
                    No schedules available for this movie.
                </p>
            )}

            {/* Proceed Button */}
            <button
                id="next-button"
                type="button"
                disabled={!selectedDate || !selectedTime || isLoading}
                onClick={handleNext}
                className="w-full py-3.5 sm:py-4 text-sm sm:text-base rounded-lg font-semibold transition bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-hover)] disabled:bg-[var(--color-surface-muted)] disabled:text-[var(--color-text-disabled)] disabled:cursor-not-allowed">
                Proceed to select seats
            </button>
        </section>
    );
}

export default function SchedulesPage() {
    return (
        <Suspense fallback={ 
            <div className="min-h-screen flex items-center justify-center text-[var(--color-text-secondary)]">Loading...</div>
        }>
            <ScheduleContent />
        </Suspense>
    );
}