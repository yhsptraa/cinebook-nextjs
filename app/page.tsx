import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { asc, eq } from "drizzle-orm";
import { Suspense } from "react";
import { db } from "@/db";
import { movies } from "@/db/schema";

type MovieCard = {
  id: number;
  title: string;
  imageUrl: string | null;
  rating: string | null;
  format: string | null;
  duration: number;
};

export default function HomePage() {
  return (
    <main className="mx-auto w-full min-w-0 max-w-7xl flex-1 px-4 pb-8 pt-2 font-[var(--font-dm-sans)] text-[var(--color-text-primary)] sm:px-6 sm:pt-3 lg:px-8">
      <section className="relative mb-10 aspect-video w-full overflow-hidden rounded-b-2xl bg-black sm:rounded-2xl">
        <Link
          href="/movies/12"
          aria-label="View Avengers: Doomsday details"
          className="absolute inset-0 z-0"
        >
          <Image
            src="/images/banner/banner-doomsday.jpg"
            alt=""
            fill
            preload
            sizes="100vw"
            className="object-cover object-center"
          />
        </Link>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10"
          style={{
            background:
              "linear-gradient(0deg, rgba(24, 8, 12, 0.78) 0%, rgba(24, 8, 12, 0.12) 58%, transparent 100%)",
          }}
        />

        <div className="absolute inset-x-0 bottom-0 z-20 flex flex-wrap justify-center gap-3 p-4 sm:p-7">
          <Link
            href="/movies/12"
            className="rounded-full bg-[var(--color-accent)] px-5 py-3 text-sm font-bold text-[var(--color-text-primary)] transition hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            View film details
          </Link>

          <Link
            href="#trending-section"
            className="rounded-full border border-white/60 bg-black/30 px-5 py-3 text-sm font-semibold text-white transition hover:bg-black/50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            Browse movies
          </Link>
        </div>
      </section>

      <Suspense
        fallback={
          <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 text-[var(--color-text-secondary)]">
            Loading movie lists...
          </div>
        }
      >
        <MovieSections />
      </Suspense>
    </main>
  );
}

async function MovieSections() {
  await connection();

  const [trending, nowPlaying, comingSoon] = await Promise.all([
    db
      .select({
        id: movies.id,
        title: movies.title,
        imageUrl: movies.image_url,
        rating: movies.rating,
        format: movies.format,
        duration: movies.duration,
      })
      .from(movies)
      .where(eq(movies.category, "trending"))
      .orderBy(asc(movies.id)),

    db
      .select({
        id: movies.id,
        title: movies.title,
        imageUrl: movies.image_url,
        rating: movies.rating,
        format: movies.format,
        duration: movies.duration,
      })
      .from(movies)
      .where(eq(movies.category, "now_playing"))
      .orderBy(asc(movies.id)),

    db
      .select({
        id: movies.id,
        title: movies.title,
        imageUrl: movies.image_url,
        rating: movies.rating,
        format: movies.format,
        duration: movies.duration,
      })
      .from(movies)
      .where(eq(movies.category, "coming_soon"))
      .orderBy(asc(movies.id)),
  ]);

  return (
    <div className="min-w-0 space-y-12">
      <MovieSection
        sectionId="trending-section"
        headingId="trending-title"
        eyebrow="Popular picks"
        title="Trending"
        movieList={trending}
      />

      <MovieSection
        sectionId="now-playing-section"
        headingId="now-playing-title"
        eyebrow="On screen"
        title="Now Playing"
        movieList={nowPlaying}
      />

      <MovieSection
        sectionId="coming-soon-section"
        headingId="coming-soon-title"
        eyebrow="On the way"
        title="Coming Soon"
        movieList={comingSoon}
      />
    </div>
  );
}

function MovieSection({
  sectionId,
  headingId,
  eyebrow,
  title,
  movieList,
}: {
  sectionId: string;
  headingId: string;
  eyebrow: string;
  title: string;
  movieList: MovieCard[];
}) {
  return (
    <section
      id={sectionId}
      aria-labelledby={headingId}
      className="min-w-0 scroll-mt-24"
    >
      <div className="mb-5 flex items-end justify-between gap-4 border-b border-[var(--color-border)] pb-4">
        <div>
          <p className="mb-1 text-xs font-bold uppercase tracking-[0.18em] text-[var(--color-primary)]">
            {eyebrow}
          </p>
          <h2
            id={headingId}
            className="font-[var(--font-Lora)] text-2xl font-semibold sm:text-3xl"
          >
            {title}
          </h2>
        </div>

        <p className="pb-1 text-sm text-[var(--color-text-secondary)]">
          {movieList.length} {movieList.length === 1 ? "movie" : "movies"}
        </p>
      </div>

      {movieList.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface-muted)] p-6 text-[var(--color-text-secondary)]">
          No movies in this category yet.
        </p>
      ) : (
        <div className="grid min-w-0 grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 xl:grid-cols-5">
          {movieList.map((movie) => (
            <article
              key={movie.id}
              className="h-full min-w-0 overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]"
            >
              <div className="aspect-[2/3] overflow-hidden bg-[var(--color-surface-muted)]">
                <Link
                  href={`/movies/${movie.id}`}
                  aria-label={`View details for ${movie.title}`}
                  className="block h-full w-full focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[var(--color-primary)]"
                >
                  {movie.imageUrl ? (
                    <Image
                      src={movie.imageUrl}
                      alt={`Poster for ${movie.title}`}
                      width={400}
                      height={600}
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center px-4 text-center text-sm text-[var(--color-text-secondary)]">
                      Poster unavailable
                    </div>
                  )}
                </Link>
              </div>

              <div className="flex min-h-[6.75rem] min-w-0 flex-col p-3 sm:p-4">
                <h3 className="line-clamp-2 min-h-11 font-[var(--font-Lora)] font-semibold leading-[1.375rem]">
                  {movie.title}
                </h3>

                <p className="mt-auto min-w-0 break-words text-[0.65rem] leading-4 text-[var(--color-text-secondary)] sm:text-xs">
                  {[movie.format, movie.rating, formatDuration(movie.duration)]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function formatDuration(duration: number): string {
  const hours = Math.floor(duration / 60);
  const minutes = duration % 60;

  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
}
