import { and, asc, eq } from "drizzle-orm";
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
import { handleError, HttpError, json } from "@/lib/api";
import { HOLD_MINUTES } from "@/lib/booking-config";
import type { BookingStatus } from "@/lib/booking-contracts";

type Context = {
  params: Promise<{ bookingCode: string }>;
};

export async function GET(_request: Request, { params }: Context) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) throw new HttpError(401, "Silakan login untuk melihat booking.");

    const { bookingCode } = await params;
    const [row] = await db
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
      .where(and(eq(bookings.booking_code, bookingCode), eq(bookings.user_id, user.id)))
      .limit(1);

    if (!row) throw new HttpError(404, "Booking tidak ditemukan.");

    const seatRows = await db
      .select({ row: seats.row, number: seats.number })
      .from(booking_seats)
      .innerJoin(seats, eq(booking_seats.seat_id, seats.id))
      .where(eq(booking_seats.booking_id, row.id))
      .orderBy(asc(seats.row), asc(seats.number));

    const createdAt = row.createdAt;
    const status: BookingStatus =
      row.status === "pending" &&
      createdAt.getTime() + HOLD_MINUTES * 60 * 1000 <= Date.now()
        ? "expired"
        : row.status;
    const seatsList = seatRows.map((seat) => `${seat.row}${seat.number}`);
    const ticketPrice = Number(row.ticketPrice);
    const subtotal = ticketPrice * seatsList.length;
    const grandTotal = Number(row.totalAmount);

    return json({
      booking: {
        bookingCode: row.bookingCode,
        movieId: row.movieId,
        movieTitle: row.movieTitle,
        moviePoster: row.moviePoster,
        cinema: row.cinema,
        cinemaLocation: row.cinemaLocation,
        studio: row.studio,
        startTime: row.startTime.toISOString(),
        seats: seatsList,
        ticketPrice,
        subtotal,
        serviceFee: Math.max(0, grandTotal - subtotal),
        paymentMethod: row.paymentMethod,
        grandTotal,
        status,
        createdAt: createdAt.toISOString(),
      },
    });
  } catch (error) {
    return handleError(error);
  }
}
