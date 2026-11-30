import type { BookingRecord, CreateBookingPayload } from "@/lib/booking-contracts";

export class BookingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BookingError";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        ...init?.headers,
      },
    });
  } catch {
    throw new BookingError("Tidak dapat terhubung ke server. Coba lagi.");
  }

  const payload = (await response.json().catch(() => null)) as
    | { error?: string; details?: { message: string }[] }
    | null;

  if (!response.ok) {
    throw new BookingError(
      payload?.details?.[0]?.message || payload?.error || "Booking gagal diproses.",
    );
  }

  return payload as T;
}

export async function createBookingRequest(
  payload: CreateBookingPayload,
): Promise<BookingRecord> {
  const result = await request<{ booking: BookingRecord }>("/api/bookings", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return result.booking;
}

export async function getBookingsRequest(): Promise<BookingRecord[]> {
  const result = await request<{ bookings: BookingRecord[] }>("/api/bookings", {
    method: "GET",
    cache: "no-store",
  });
  return result.bookings;
}

export async function getBookingRequest(code: string): Promise<BookingRecord> {
  const result = await request<{ booking: BookingRecord }>(
    `/api/bookings/${encodeURIComponent(code)}`,
    { method: "GET", cache: "no-store" },
  );
  return result.booking;
}
