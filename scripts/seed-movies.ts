import "dotenv/config";
import mysql from "mysql2/promise";
import { drizzle } from "drizzle-orm/mysql2";
import { movieData } from "../data/movies";
import { movies } from "../db/schema";

function durationToMinutes(value: string): number {
  const hours = Number(value.match(/(\d+)\s*h/i)?.[1] ?? "0");
  const minutes = Number(value.match(/(\d+)\s*m/i)?.[1] ?? "0");
  const totalMinutes = hours * 60 + minutes;

  if (totalMinutes <= 0) {
    throw new Error(`Format durasi film tidak dikenali: "${value}"`);
  }

  return totalMinutes;
}

const categorizedMovies = [
  ...movieData.trending.map((movie) => ({
    movie,
    category: "trending" as const,
  })),
  ...movieData.nowPlaying.map((movie) => ({
    movie,
    category: "now_playing" as const,
  })),
  ...movieData.comingSoon.map((movie) => ({
    movie,
    category: "coming_soon" as const,
  })),
];

const seedMovies = categorizedMovies.map(({ movie, category }) => ({
  id: movie.id,
  title: movie.title,
  category,
  image_url: movie.poster.replace(/^assets\//, "/"),
  format: movie.format,
  rating: movie.rating,
  duration: durationToMinutes(movie.duration),
  synopsis: movie.synopsis.trim(),
}));

async function main() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error("DATABASE_URL belum diatur di .env");
  }

  const connection = await mysql.createConnection(databaseUrl);

  try {
    const db = drizzle({ client: connection });

    for (const movie of seedMovies) {
      await db
        .insert(movies)
        .values(movie)
        .onDuplicateKeyUpdate({
          set: {
            title: movie.title,
            category: movie.category,
            image_url: movie.image_url,
            format: movie.format,
            rating: movie.rating,
            duration: movie.duration,
            synopsis: movie.synopsis,
          },
        });
    }

    console.log(
      `Seeder selesai: ${seedMovies.length} film diperbarui/dimasukkan.`,
    );
  } finally {
    await connection.end();
  }
}

main().catch((error: unknown) => {
  console.error("Seeder film gagal:", error);
  process.exitCode = 1;
});