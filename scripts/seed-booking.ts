import "dotenv/config";
import mysql from "mysql2/promise";
import { drizzle } from "drizzle-orm/mysql2";
import { cinemas, movies, schedules, seats, studios } from "../db/schema";

const ROWS = ["A", "B", "C", "D", "E"];
const COLS = 12;
const SHOW_HOURS = [9, 13, 16, 19];
const DAYS_AHEAD = 4;
const STUDIO_COUNT = 6;
const TICKET_PRICE = 50000;

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL belum diatur di .env");

  const connection = await mysql.createConnection(databaseUrl);
  try {
    const db = drizzle({ client: connection });

    if ((await db.select().from(cinemas).limit(1)).length > 0) {
      console.log("Sudah ada data cinema, seed dilewati.");
      return;
    }

    const movieRows = await db.select().from(movies);
    if (movieRows.length === 0) {
      throw new Error("Tabel movies kosong. Jalankan db:seed:movies dulu.");
    }

    const [cinema] = await db
      .insert(cinemas)
      .values({ name: "CineBook Central", location: "Jakarta" });

    const studioIds: number[] = [];
    for (let i = 1; i <= STUDIO_COUNT; i++) {
      const [s] = await db.insert(studios).values({
        cinema_id: cinema.insertId,
        name: `Studio ${i}`,
        type: "deluxe",
        capacity: ROWS.length * COLS,
      });
      studioIds.push(s.insertId);
      await db.insert(seats).values(
        ROWS.flatMap((row) =>
          Array.from({ length: COLS }, (_, n) => ({
            studio_id: s.insertId,
            row,
            number: n + 1,
          })),
        ),
      );
    }

    const rows = [];
    for (const movie of movieRows) {
      const studioId = studioIds[(movie.id - 1) % STUDIO_COUNT];
      for (let d = 1; d <= DAYS_AHEAD; d++) {
        for (const hour of SHOW_HOURS) {
          const start = new Date();
          start.setDate(start.getDate() + d);
          start.setHours(hour, 0, 0, 0);
          rows.push({
            movie_id: movie.id,
            studio_id: studioId,
            start_time: start,
            end_time: new Date(start.getTime() + movie.duration * 60_000),
            ticket_price: TICKET_PRICE.toFixed(2),
          });
        }
      }
    }
    await db.insert(schedules).values(rows);

    console.log(`Seed selesai: 1 cinema, ${STUDIO_COUNT} studio, ${rows.length} jadwal.`);
  } finally {
    await connection.end();
  }
}

main().catch((error: unknown) => {
  console.error("Seeder booking gagal:", error);
  process.exitCode = 1;
});