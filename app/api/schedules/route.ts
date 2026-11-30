import { and, asc, eq, gt, sql } from "drizzle-orm";
import { connection } from "next/server";
import { z } from "zod";

import { db } from "@/db";
import { cinemas, schedules, studios } from "@/db/schema";
import { handleError, json } from "@/lib/api";

const querySchema = z.object({
  movieId: z.coerce.number().int().positive(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD.")
    .optional(),
});

export async function GET(req: Request) {
  await connection();

  try {
    const { searchParams } = new URL(req.url);

    const query = querySchema.parse({
      movieId: searchParams.get("movieId"),
      date: searchParams.get("date") ?? undefined,
    });

    const rows = await db
      .select({
        id: schedules.id,
        startTime: schedules.start_time,
        endTime: schedules.end_time,
        ticketPrice: schedules.ticket_price,
        status: schedules.status,

        studioId: studios.id,
        studioName: studios.name,
        studioType: studios.type,
        capacity: studios.capacity,

        cinemaId: cinemas.id,
        cinemaName: cinemas.name,
        cinemaLocation: cinemas.location,
      })
      .from(schedules)
      .innerJoin(
        studios,
        eq(schedules.studio_id, studios.id),
      )
      .innerJoin(
        cinemas,
        eq(studios.cinema_id, cinemas.id),
      )
      .where(
        and(
          eq(schedules.movie_id, query.movieId),
          gt(schedules.start_time, sql`NOW()`),
          query.date
            ? sql`DATE(${schedules.start_time}) = ${query.date}`
            : undefined,
        ),
      )
      .orderBy(asc(schedules.start_time));

    return json({
      schedules: rows.map((row) => ({
        id: row.id,
        startTime: row.startTime,
        endTime: row.endTime,
        ticketPrice: Number(row.ticketPrice),
        status: row.status,

        studio: {
          id: row.studioId,
          name: row.studioName,
          type: row.studioType,
          capacity: row.capacity,
        },

        cinema: {
          id: row.cinemaId,
          name: row.cinemaName,
          location: row.cinemaLocation,
        },
      })),
    });
  } catch (error) {
    return handleError(error);
  }
}
