import { randomBytes } from "node:crypto";
import { and, asc, desc, eq, inArray, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  booking_seats,
  bookings,
  cinemas,
  movies,
  schedules,
  seats,
  studios,
} from "@/db/schema";
import { getAuthenticatedUser } from "@/lib/auth-server";
import { handleError, HttpError, json, readJson } from "@/lib/api";
import {
  HOLD_MINUTES,
  MAX_SEATS_PER_BOOKING,
  PAYMENT_METHODS,
  SERVICE_FEE,
} from "@/lib/booking-config";
import type { BookingStatus } from "@/lib/booking-contracts";

const createBookingSchema = z.object({
  scheduleId: z.coerce.number().int().positive(),
  seatIds: z
    .array(z.coerce.number().int().positive())
    .min(1, "Pilih minimal satu kursi.")
    .max(MAX_SEATS_PER_BOOKING, `Maksimal ${MAX_SEATS_PER_BOOKING} kursi per booking.`)
    .refine((ids) => new Set(ids).size === ids.length, "Kursi tidak boleh dipilih lebih dari sekali."),
  paymentMethod: z.enum(PAYMENT_METHODS),
});

function publicStatus(status: string, createdAt: Date): BookingStatus {
  if (
    status === "pending" &&
    createdAt.getTime() + HOLD_MINUTES * 60 * 1000 <= Date.now()
  ) {
    return "expired";
  }
  return status as BookingStatus;
}

function toBookingRecord(
  booking: {
    bookingCode: string;
    movieId: number;
    movieTitle: string;
    moviePoster: string | null;
    cinema: string;
    cinemaLocation: string;
    studio: string;
    startTime: Date;
    ticketPrice: number;
    paymentMethod: string;
    totalAmount: number;
    status: string;
    createdAt: Date;
  },
  seatLabels: string[],
) {
  const subtotal = booking.ticketPrice * seatLabels.length;
  return {
    bookingCode: booking.bookingCode,
    movieId: booking.movieId,
    movieTitle: booking.movieTitle,
    moviePoster: booking.moviePoster,
    cinema: booking.cinema,
    cinemaLocation: booking.cinemaLocation,
    studio: booking.studio,
    startTime: booking.startTime.toISOString(),
    seats: seatLabels,
    ticketPrice: booking.ticketPrice,
    subtotal,
    serviceFee: Math.max(0, booking.totalAmount - subtotal),
    paymentMethod: booking.paymentMethod,
    grandTotal: booking.totalAmount,
    status: publicStatus(booking.status, booking.createdAt),
    createdAt: booking.createdAt.toISOString(),
  };
}

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) throw new HttpError(401, "Silakan login untuk memesan tiket.");

    const payload = createBookingSchema.parse(await readJson(request));
    const booking = await db.transaction(async (tx) => {
      const [schedule] = await tx
        .select({
          id: schedules.id,
          movieId: movies.id,
          movieTitle: movies.title,
          moviePoster: movies.image_url,
          studioId: studios.id,
          studioName: studios.name,
          cinemaName: cinemas.name,
          cinemaLocation: cinemas.location,
          startTime: schedules.start_time,
          ticketPrice: schedules.ticket_price,
          scheduleStatus: schedules.status,
        })
        .from(schedules)
        .innerJoin(movies, eq(schedules.movie_id, movies.id))
        .innerJoin(studios, eq(schedules.studio_id, studios.id))
        .innerJoin(cinemas, eq(studios.cinema_id, cinemas.id))
        .where(eq(schedules.id, payload.scheduleId))
        .for("update")
        .limit(1);

      if (!schedule) throw new HttpError(404, "Jadwal tidak ditemukan.");
      if (
        schedule.scheduleStatus !== "available" ||
        schedule.startTime.getTime() <= Date.now()
      ) {
        throw new HttpError(409, "Jadwal ini sudah tidak tersedia.");
      }

      const selectedSeats = await tx
        .select({
          id: seats.id,
          row: seats.row,
          number: seats.number,
        })
        .from(seats)
        .where(
          and(
            eq(seats.studio_id, schedule.studioId),
            inArray(seats.id, payload.seatIds),
          ),
        )
        .orderBy(asc(seats.row), asc(seats.number));

      if (selectedSeats.length !== payload.seatIds.length) {
        throw new HttpError(400, "Kursi tidak sesuai dengan studio jadwal ini.");
      }

      const takenSeats = await tx
        .select({ seatId: booking_seats.seat_id })
        .from(booking_seats)
        .innerJoin(bookings, eq(booking_seats.booking_id, bookings.id))
        .where(
          and(
            eq(bookings.schedule_id, schedule.id),
            inArray(booking_seats.seat_id, payload.seatIds),
            or(
              eq(bookings.status, "confirmed"),
              and(
                eq(bookings.status, "pending"),
                sql`${bookings.created_at} > DATE_SUB(
                  NOW(), INTERVAL ${HOLD_MINUTES} MINUTE
                )`,
              ),
            ),
          ),
        );

      if (takenSeats.length > 0) {
        const labels = new Set(takenSeats.map(({ seatId }) => seatId));
        const takenLabels = selectedSeats
          .filter((seat) => labels.has(seat.id))
          .map((seat) => `${seat.row}${seat.number}`);
        throw new HttpError(
          409,
          `Kursi ${takenLabels.join(", ")} baru saja dipesan. Silakan pilih kursi lain.`,
        );
      }

      const ticketPrice = Number(schedule.ticketPrice);
      const subtotal = ticketPrice * selectedSeats.length;
      const totalAmount = subtotal + SERVICE_FEE;
      const bookingCode = `CB-${Date.now().toString(36).toUpperCase()}-${randomBytes(3).toString("hex").toUpperCase()}`;

      await tx.insert(bookings).values({
        booking_code: bookingCode,
        user_id: user.id,
        schedule_id: schedule.id,
        total_amount: totalAmount.toFixed(2),
        payment_method: payload.paymentMethod,
        status: "pending",
      });

      const [created] = await tx
        .select({ id: bookings.id, createdAt: bookings.created_at })
        .from(bookings)
        .where(eq(bookings.booking_code, bookingCode))
        .limit(1);

      if (!created) throw new Error("Booking gagal disimpan.");

      await tx.insert(booking_seats).values(
        selectedSeats.map((seat) => ({
          booking_id: created.id,
          seat_id: seat.id,
          price: ticketPrice.toFixed(2),
        })),
      );

      return toBookingRecord(
        {
          bookingCode,
          movieId: schedule.movieId,
          movieTitle: schedule.movieTitle,
          moviePoster: schedule.moviePoster,
          cinema: schedule.cinemaName,
          cinemaLocation: schedule.cinemaLocation,
          studio: schedule.studioName,
          startTime: schedule.startTime,
          ticketPrice,
          paymentMethod: payload.paymentMethod,
          totalAmount,
          status: "pending",
          createdAt: created.createdAt,
        },
        selectedSeats.map((seat) => `${seat.row}${seat.number}`),
      );
    });

    return json({ booking }, 201);
  } catch (error) {
    return handleError(error);
  }
}

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) throw new HttpError(401, "Silakan login untuk melihat booking.");

    const rows = await db
      .select({
        id: bookings.id,
        bookingCode: bookings.booking_code,
        movieId: movies.id,
        movieTitle: movies.title,
        moviePoster: movies.image_url,
        cinema: cinemas.name,
        cinemaLocation: cinemas.location,
        studio: studios.name,
        startTime: schedules.start_time,
        ticketPrice: schedules.ticket_price,
        paymentMethod: bookings.payment_method,
        totalAmount: bookings.total_amount,
        status: bookings.status,
        createdAt: bookings.created_at,
      })
      .from(bookings)
      .innerJoin(schedules, eq(bookings.schedule_id, schedules.id))
      .innerJoin(movies, eq(schedules.movie_id, movies.id))
      .innerJoin(studios, eq(schedules.studio_id, studios.id))
      .innerJoin(cinemas, eq(studios.cinema_id, cinemas.id))
      .where(eq(bookings.user_id, user.id))
      .orderBy(desc(bookings.created_at));

    if (rows.length === 0) return json({ bookings: [] });

    const bookingIds = rows.map((row) => row.id);
    const seatRows = await db
      .select({
        bookingId: booking_seats.booking_id,
        row: seats.row,
        number: seats.number,
      })
      .from(booking_seats)
      .innerJoin(seats, eq(booking_seats.seat_id, seats.id))
      .where(inArray(booking_seats.booking_id, bookingIds))
      .orderBy(asc(seats.row), asc(seats.number));

    const labelsByBooking = new Map<number, string[]>();
    for (const seat of seatRows) {
      const labels = labelsByBooking.get(seat.bookingId) ?? [];
      labels.push(`${seat.row}${seat.number}`);
      labelsByBooking.set(seat.bookingId, labels);
    }

    return json({
      bookings: rows.map((row) =>
        toBookingRecord(
          {
            bookingCode: row.bookingCode,
            movieId: row.movieId,
            movieTitle: row.movieTitle,
            moviePoster: row.moviePoster,
            cinema: row.cinema,
            cinemaLocation: row.cinemaLocation,
            studio: row.studio,
            startTime: row.startTime,
            ticketPrice: Number(row.ticketPrice),
            paymentMethod: row.paymentMethod,
            totalAmount: Number(row.totalAmount),
            status: row.status,
            createdAt: row.createdAt,
          },
          labelsByBooking.get(row.id) ?? [],
        ),
      ),
    });
  } catch (error) {
    return handleError(error);
  }
}
