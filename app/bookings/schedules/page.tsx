"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

type Movie = {
  id: number;
  title: string;
  imageUrl: string | null;
  format: string | null;
  rating: string | null;
  duration: number;
  synopsis: string | null;
};

type Showtime = {
  id: number;
  startTime: string;
  ticketPrice: number;
  status: string;
  studio: { id: number; name: string; type: string; capacity: number };
  cinema: { id: number; name: string; location: string };
};

const STORAGE_KEY = "cinebook_booking";

function dateKey(value: string): string {
  const date = new Date(value);
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function formatTime(value: string): string {
  return new Date(value).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return hours ? `${hours}h ${remainingMinutes}m` : `${remainingMinutes}m`;
}

function ScheduleContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const movieId = Number(searchParams.get("id"));
  const [movie, setMovie] = useState<Movie | null>(null);
  const [schedules, setSchedules] = useState<Showtime[]>([]);
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedScheduleId, setSelectedScheduleId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadMovieAndSchedules() {
      setLoading(true);
      setError("");
      setMovie(null);
      setSchedules([]);

      if (!Number.isInteger(movieId) || movieId < 1) {
        setError("Movie not found");
        setLoading(false);
        return;
      }

      try {
        const [movieResponse, scheduleResponse] = await Promise.all([
          fetch(`/api/movies/${movieId}`, { cache: "no-store" }),
          fetch(`/api/schedules?movieId=${movieId}`, { cache: "no-store" }),
        ]);
        const moviePayload = (await movieResponse.json()) as {
          movie?: Movie;
          error?: string;
        };
        const schedulePayload = (await scheduleResponse.json()) as {
          schedules?: Showtime[];
          error?: string;
        };

        if (!movieResponse.ok || !moviePayload.movie) {
          throw new Error(moviePayload.error || "The movie you are looking for is unavailable.");
        }
        if (!scheduleResponse.ok) {
          throw new Error(schedulePayload.error || "Showtimes could not be loaded.");
        }
        if (!active) return;

        const availableSchedules = (schedulePayload.schedules ?? []).filter(
          (item) => item.status === "available",
        );
        setMovie(moviePayload.movie);
        setSchedules(availableSchedules);
        setSelectedDate(
          availableSchedules.length > 0
            ? dateKey(availableSchedules[0].startTime)
            : "",
        );
      } catch (loadError) {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Showtimes could not be loaded.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadMovieAndSchedules();
    return () => {
      active = false;
    };
  }, [movieId]);

  const dateOptions = useMemo(() => {
    const seen = new Set<string>();
    return schedules.flatMap((schedule) => {
      const key = dateKey(schedule.startTime);
      if (seen.has(key)) return [];
      seen.add(key);
      return [{ key, label: formatDate(schedule.startTime) }];
    });
  }, [schedules]);

  const showtimes = schedules.filter(
    (schedule) => dateKey(schedule.startTime) === selectedDate,
  );
  const selectedSchedule = schedules.find(
    (schedule) => schedule.id === selectedScheduleId,
  );
  const displayPrice =
    selectedSchedule?.ticketPrice ?? schedules[0]?.ticketPrice ?? 0;

  const handleNext = () => {
    if (!movie || !selectedSchedule) return;

    const bookingData = {
      scheduleId: selectedSchedule.id,
      movieId: movie.id,
      movieTitle: movie.title,
      moviePrice: selectedSchedule.ticketPrice,
      moviePoster: movie.imageUrl,
      cinema: selectedSchedule.cinema.name,
      cinemaLocation: selectedSchedule.cinema.location,
      studio: selectedSchedule.studio.name,
      startTime: selectedSchedule.startTime,
      date: formatDate(selectedSchedule.startTime),
      time: formatTime(selectedSchedule.startTime),
      seatIds: [] as number[],
      seats: [] as string[],
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(bookingData));
    router.push(
      `/bookings/seats?id=${movie.id}&scheduleId=${selectedSchedule.id}`,
    );
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center text-[var(--color-text-secondary)]">
        Loading showtimes...
      </div>
    );
  }

  if (!movie) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4 sm:px-6">
        <div className="text-center max-w-md">
          <h2 className="text-xl sm:text-2xl font-bold mb-3 text-[var(--color-text-primary)]">
            Movie not found
          </h2>
          <p className="text-sm sm:text-base text-[var(--color-text-secondary)] mb-6">
            {error || "The movie you are looking for is unavailable."}
          </p>
          <Link
            href="/"
            className="inline-block w-full sm:w-auto px-6 py-3 rounded-lg bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-hover)] transition"
          >
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <section className="max-w-3xl lg:max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-10">
      <h2 className="text-2xl sm:text-3xl font-bold mb-6 sm:mb-8 text-[var(--color-text-primary)]">
        Select schedule
      </h2>
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5 p-4 sm:p-5 rounded-xl mb-8 sm:mb-10 bg-[var(--color-background)] border border-[var(--color-border)] shadow-[var(--shadow-card)]">
        {movie.imageUrl ? (
          <img
            id="movie-poster"
            src={movie.imageUrl}
            alt={movie.title}
            className="w-24 h-36 sm:w-28 sm:h-40 object-cover rounded-lg shrink-0"
          />
        ) : (
          <div className="w-24 h-36 sm:w-28 sm:h-40 rounded-lg bg-[var(--color-surface-muted)] shrink-0" />
        )}
        <div className="min-w-0">
          <h3
            id="movie-title"
            className="text-lg sm:text-xl font-bold mb-2 text-[var(--color-text-primary)]"
          >
            {movie.title}
          </h3>
          <p
            id="movie-genre"
            className="text-xs sm:text-sm mb-3 text-[var(--color-text-secondary)]"
          >
            {movie.rating || "R13+"}
            {" • "}
            {formatDuration(movie.duration)}
          </p>
          <p className="text-xs sm:text-sm text-[var(--color-text-primary)]">
            Price: <span id="movie-price" className="font-semibold">
              Rp {displayPrice.toLocaleString("id-ID")}
            </span>{" / ticket"}
          </p>
        </div>
      </div>

      {error && (
        <p role="alert" className="mb-5 text-sm text-red-600">{error}</p>
      )}

      <div className="mb-7 sm:mb-8">
        <p className="text-sm sm:text-base font-semibold mb-3 sm:mb-4 text-[var(--color-text-primary)]">
          Select date
        </p>
        {dateOptions.length > 0 ? (
          <div id="date-list" className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2.5 sm:gap-3">
            {dateOptions.map((date) => (
              <button
                key={date.key}
                type="button"
                className={`px-4 sm:px-5 py-2.5 sm:py-3 text-sm sm:text-base rounded-lg border transition ${
                  selectedDate === date.key
                    ? "bg-[var(--color-primary)] text-[var(--color-on-primary)] border-[var(--color-primary)]"
                    : "bg-[var(--color-background)] text-[var(--color-text-primary)] border-[var(--color-border)] hover:border-[var(--color-border-strong)]"
                }`}
                onClick={() => {
                  setSelectedDate(date.key);
                  setSelectedScheduleId(null);
                }}
              >
                {date.label}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-sm text-[var(--color-text-secondary)]">
            No upcoming showtimes are available for this movie.
          </p>
        )}
      </div>

      <div className="mb-8 sm:mb-10">
        <p className="text-sm sm:text-base font-semibold mb-3 sm:mb-4 text-[var(--color-text-primary)]">
          Select showtime
        </p>
        {showtimes.length > 0 ? (
          <div id="time-list" className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2.5 sm:gap-3">
            {showtimes.map((item) => {
              const active = selectedScheduleId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`sm:min-w-24 px-4 sm:px-5 py-2.5 sm:py-3 rounded-lg border transition text-left ${
                    active
                      ? "bg-[var(--color-primary)] text-[var(--color-on-primary)] border-[var(--color-primary)]"
                      : "bg-[var(--color-background)] text-[var(--color-text-primary)] border-[var(--color-border)] hover:border-[var(--color-border-strong)]"
                  }`}
                  onClick={() => setSelectedScheduleId(item.id)}
                >
                  <span className="block text-sm sm:text-base font-semibold">
                    {formatTime(item.startTime)}
                  </span>
                  <small className={`text-xs ${active ? "text-[var(--color-primary-soft)]" : "text-[var(--color-text-secondary)]"}`}>
                    {item.cinema.name} · {item.studio.name}
                  </small>
                </button>
              );
            })}
          </div>
        ) : dateOptions.length > 0 ? (
          <p className="text-sm text-[var(--color-text-secondary)]">
            No showtimes are available on this date.
          </p>
        ) : null}
      </div>

      <button
        id="next-button"
        type="button"
        disabled={!selectedSchedule}
        onClick={handleNext}
        className="w-full py-3.5 sm:py-4 text-sm sm:text-base rounded-lg font-semibold transition bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-hover)] disabled:bg-[var(--color-surface-muted)] disabled:text-[var(--color-text-disabled)] disabled:cursor-not-allowed"
      >
        Proceed to select seats
      </button>
    </section>
  );
}

export default function SchedulesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-[var(--color-text-secondary)]">
          Loading...
        </div>
      }
    >
      <ScheduleContent />
    </Suspense>
  );
}
