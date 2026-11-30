import "dotenv/config";
import mysql from "mysql2/promise";
import { and, eq, or } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  cinemas,
  movies,
  schedules,
  seats,
  studios,
} from "../db/schema";

const SHOWTIME_HOURS = [10, 14, 18, 22];
const SEAT_ROWS = ["A", "B", "C", "D", "E"];
const SEATS_PER_ROW = 12;
const DAYS_AHEAD = 7;

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL belum diatur di .env");

  const connection = await mysql.createConnection(databaseUrl);
  try {
    const db = drizzle({ client: connection });
    const nowPlayingMovies = await db
      .select({ id: movies.id, duration: movies.duration })
      .from(movies)
      .where(
        or(
          eq(movies.category, "now_playing"),
          eq(movies.category, "trending"),
        ),
      );

    if (nowPlayingMovies.length === 0) {
      throw new Error("Seed film terlebih dahulu: npm run db:seed:movies");
    }

    let [cinema] = await db
      .select()
      .from(cinemas)
      .where(eq(cinemas.name, "CineBook Central"))
      .limit(1);

    if (!cinema) {
      await db.insert(cinemas).values({
        name: "CineBook Central",
        location: "Jakarta",
      });
      [cinema] = await db
        .select()
        .from(cinemas)
        .where(eq(cinemas.name, "CineBook Central"))
        .limit(1);
    }

    if (!cinema) throw new Error("Data bioskop demo gagal dibuat.");

    const studioCount = Math.ceil(nowPlayingMovies.length / SHOWTIME_HOURS.length);
    const demoStudios = [];

    for (let index = 0; index < studioCount; index += 1) {
      const name = `Studio ${index + 1}`;
      let [studio] = await db
        .select()
        .from(studios)
        .where(and(eq(studios.cinema_id, cinema.id), eq(studios.name, name)))
        .limit(1);

      if (!studio) {
        await db.insert(studios).values({
          cinema_id: cinema.id,
          name,
          type: "deluxe",
          capacity: SEAT_ROWS.length * SEATS_PER_ROW,
        });
        [studio] = await db
          .select()
          .from(studios)
          .where(and(eq(studios.cinema_id, cinema.id), eq(studios.name, name)))
          .limit(1);
      }

      if (!studio) throw new Error(`${name} gagal dibuat.`);
      demoStudios.push(studio);

      const configuredSeats = await db
        .select({ row: seats.row, number: seats.number })
        .from(seats)
        .where(eq(seats.studio_id, studio.id));
      const existingSeatLabels = new Set(
        configuredSeats.map((seat) => `${seat.row}${seat.number}`),
      );
      const missingSeats = SEAT_ROWS.flatMap((row) =>
        Array.from({ length: SEATS_PER_ROW }, (_, index) => ({
          studio_id: studio.id,
          row,
          number: index + 1,
        })).filter((seat) => !existingSeatLabels.has(`${seat.row}${seat.number}`)),
      );

      if (missingSeats.length > 0) await db.insert(seats).values(missingSeats);
    }

    for (let dayOffset = 1; dayOffset <= DAYS_AHEAD; dayOffset += 1) {
      for (let index = 0; index < nowPlayingMovies.length; index += 1) {
        const movie = nowPlayingMovies[index];
        const studio = demoStudios[Math.floor(index / SHOWTIME_HOURS.length)];
        const showtimeHour = SHOWTIME_HOURS[index % SHOWTIME_HOURS.length];
        const startTime = new Date();
        startTime.setDate(startTime.getDate() + dayOffset);
        startTime.setHours(showtimeHour, 0, 0, 0);
        const endTime = new Date(startTime.getTime() + movie.duration * 60_000);

        const [existingSchedule] = await db
          .select({ id: schedules.id })
          .from(schedules)
          .where(
            and(
              eq(schedules.movie_id, movie.id),
              eq(schedules.studio_id, studio.id),
              eq(schedules.start_time, startTime),
            ),
          )
          .limit(1);

        if (!existingSchedule) {
          await db.insert(schedules).values({
            movie_id: movie.id,
            studio_id: studio.id,
            start_time: startTime,
            end_time: endTime,
            ticket_price: "50000.00",
            status: "available",
          });
        }
      }
    }

    console.log(
      `Demo schedules ready: ${nowPlayingMovies.length} movies, ${demoStudios.length} studios, ${DAYS_AHEAD} days ahead.`,
    );
  } finally {
    await connection.end();
  }
}

main().catch((error: unknown) => {
  console.error("Seeder jadwal demo gagal:", error);
  process.exitCode = 1;
});
