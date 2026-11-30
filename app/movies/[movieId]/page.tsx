import Image from "next/image";
import Link from "next/link";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { db } from "@/db";
import { movies } from "@/db/schema";

type MoviePageProps = {
  params: Promise<{ movieId: string }>;
};

export default function MoviePage({ params }: MoviePageProps) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-12">
      <Suspense fallback={<p>Loading movie details...</p>}>
        <MovieDetails params={params} />
      </Suspense>
    </main>
  );
}

async function MovieDetails({ params }: MoviePageProps) {
  const { movieId } = await params;
  const id = Number(movieId);

  if (!Number.isInteger(id) || id < 1) {
    notFound();
  }

  const [movie] = await db
    .select()
    .from(movies)
    .where(eq(movies.id, id))
    .limit(1);

  if (!movie) {
    notFound();
  }

  const hours = Math.floor(movie.duration / 60);
  const minutes = movie.duration % 60;
  const durationLabel = hours ? `${hours}h ${minutes}m` : `${minutes}m`;

  return (
    <article className="grid gap-8 md:grid-cols-[minmax(220px,360px)_1fr]">
      {movie.image_url && (
        <Image
          src={movie.image_url}
          alt={`Poster for ${movie.title}`}
          width={480}
          height={720}
          className="h-auto w-full rounded-xl object-cover"
        />
      )}

      <div>
        <h1 className="text-3xl font-semibold text-[var(--color-text-primary)]">
          {movie.title}
        </h1>

        <p className="mt-3 text-[var(--color-text-secondary)]">
          {[movie.rating, movie.format, durationLabel]
            .filter(Boolean)
            .join(" · ")}
        </p>

        {movie.synopsis && (
          <p className="mt-6 whitespace-pre-line leading-7 text-[var(--color-text-primary)]">
            {movie.synopsis}
          </p>
        )}

        {movie.category !== "coming_soon" && (
          <Link
            href={`/bookings/schedules?id=${movie.id}`}
            className="mt-8 inline-flex rounded-lg bg-[var(--color-primary)] px-6 py-3 text-sm font-semibold text-[var(--color-on-primary)] transition hover:bg-[var(--color-primary-hover)]"
          >
            Choose showtime
          </Link>
        )}
      </div>
    </article>
  );
}
