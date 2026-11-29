import { and, asc, eq, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { booking_seats, bookings, schedules, seats } from "@/db/schema";
import { HttpError, handleError, json } from "@/lib/api";
import { HOLD_MINUTES } from "@/lib/booking-config";

type Context = {
  params: Promise<{ scheduleId: string }>;
};

const scheduleIdSchema = z.coerce.number().int().positive();

export async function GET(_req: Request, { params }: Context) {
  try {
    const { scheduleId: rawId } = await params;

    console.log("Raw scheduleId:", rawId);
    console.log("Parsed scheduleId:", scheduleIdSchema.safeParse(rawId));

    const scheduleId = scheduleIdSchema.parse(rawId);

    const [schedule] = await db
      .select({
        id: schedules.id,
        studioId: schedules.studio_id,
        ticketPrice: schedules.ticket_price,
        status: schedules.status,
        started: sql<number>`(${schedules.start_time} <= NOW())`,
      })
      .from(schedules)
      .where(eq(schedules.id, scheduleId))
      .limit(1);

    if (!schedule) {
      throw new HttpError(404, "Jadwal tidak ditemukan.");
    }

    if (schedule.status === "completed" || Number(schedule.started)) {
      throw new HttpError(409, "Jadwal ini sudah dimulai atau selesai.");
    }

    const [studioSeats, takenSeats] = await Promise.all([
      db
        .select({
          id: seats.id,
          row: seats.row,
          number: seats.number,
        })
        .from(seats)
        .where(eq(seats.studio_id, schedule.studioId))
        .orderBy(asc(seats.row), asc(seats.number)),

      db
        .select({
          seatId: booking_seats.seat_id,
        })
        .from(booking_seats)
        .innerJoin(
          bookings,
          eq(booking_seats.booking_id, bookings.id),
        )
        .where(
          and(
            eq(bookings.schedule_id, scheduleId),
            or(
              eq(bookings.status, "confirmed"),
              and(
                eq(bookings.status, "pending"),
                sql`${bookings.created_at} > DATE_SUB(
                  NOW(),
                  INTERVAL ${HOLD_MINUTES} MINUTE
                )`,
              ),
            ),
          ),
        ),
    ]);

    const takenIds = new Set(takenSeats.map((seat) => seat.seatId));

    return json({
      scheduleId: schedule.id,
      ticketPrice: Number(schedule.ticketPrice),
      status: schedule.status,
      seats: studioSeats.map((seat) => ({
        id: seat.id,
        label: `${seat.row}${seat.number}`,
        row: seat.row,
        number: seat.number,
        available:
          schedule.status === "available" && !takenIds.has(seat.id),
      })),
    });
  } catch (error) {
    return handleError(error);
  }
}