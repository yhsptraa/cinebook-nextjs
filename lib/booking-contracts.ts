export type BookingStatus = "pending" | "confirmed" | "cancelled" | "expired";

export type BookingRecord = {
  bookingCode: string;
  movieId: number;
  movieTitle: string;
  moviePoster: string | null;
  cinema: string;
  cinemaLocation: string;
  studio: string;
  startTime: string;
  seats: string[];
  ticketPrice: number;
  subtotal: number;
  serviceFee: number;
  paymentMethod: string;
  grandTotal: number;
  status: BookingStatus;
  createdAt: string;
};

export type CreateBookingPayload = {
  scheduleId: number;
  seatIds: number[];
  paymentMethod: "QRIS" | "Transfer Bank";
};
