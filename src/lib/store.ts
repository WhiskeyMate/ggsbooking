const STORAGE_KEY = "ggs_bookings";
const MAX_BOOKINGS_PER_DAY = 3;

export interface Booking {
  id: string;
  booking_date: string;
  status: "pending" | "accepted" | "denied";
  customer_name: string;
  contact_number: string;
  email: string | null;
  vehicle_rego: string;
  vehicle_make: string;
  vehicle_model: string;
  vehicle_year: number;
  kilometres: number;
  service_type: string;
  notes: string | null;
  faults: string | null;
  estimated_price_min: number | null;
  estimated_price_max: number | null;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

function loadBookings(): Booking[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveBookings(bookings: Booking[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
}

export function getAllBookings(filter?: { status?: string; date?: string }): Booking[] {
  let bookings = loadBookings();
  if (filter?.status) {
    bookings = bookings.filter((b) => b.status === filter.status);
  }
  if (filter?.date) {
    bookings = bookings.filter((b) => b.booking_date === filter.date);
  }
  bookings.sort((a, b) => a.booking_date.localeCompare(b.booking_date) || a.created_at.localeCompare(b.created_at));
  return bookings;
}

export function getBookingCountForDate(date: string): number {
  const bookings = loadBookings();
  return bookings.filter((b) => b.booking_date === date && b.status !== "denied").length;
}

export function getDateAvailability(
  startDate: string,
  endDate: string
): Record<string, { booked: number; remaining: number; available: boolean }> {
  const bookings = loadBookings();
  const counts: Record<string, number> = {};

  for (const b of bookings) {
    if (b.booking_date >= startDate && b.booking_date <= endDate && b.status !== "denied") {
      counts[b.booking_date] = (counts[b.booking_date] || 0) + 1;
    }
  }

  const result: Record<string, { booked: number; remaining: number; available: boolean }> = {};
  const current = new Date(startDate + "T00:00:00");
  const end = new Date(endDate + "T00:00:00");

  while (current <= end) {
    const dateStr = current.toISOString().split("T")[0];
    const booked = counts[dateStr] || 0;
    const dayOfWeek = current.getDay();
    const isWeekday = dayOfWeek !== 0 && dayOfWeek !== 6;

    result[dateStr] = {
      booked,
      remaining: isWeekday ? MAX_BOOKINGS_PER_DAY - booked : 0,
      available: isWeekday && booked < MAX_BOOKINGS_PER_DAY,
    };

    current.setDate(current.getDate() + 1);
  }

  return result;
}

export function createBooking(data: {
  booking_date: string;
  customer_name: string;
  contact_number: string;
  email?: string;
  vehicle_rego: string;
  vehicle_make: string;
  vehicle_model: string;
  vehicle_year: number;
  kilometres: number;
  service_type: string;
  notes?: string;
  faults?: string;
  estimated_price_min?: number;
  estimated_price_max?: number;
}): { success: true; booking: Booking } | { success: false; error: string } {
  const count = getBookingCountForDate(data.booking_date);
  if (count >= MAX_BOOKINGS_PER_DAY) {
    return { success: false, error: "This date is fully booked. Please select another date." };
  }

  const bookingDate = new Date(data.booking_date + "T00:00:00");
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (bookingDate < today) {
    return { success: false, error: "Booking date must be in the future" };
  }

  const dayOfWeek = bookingDate.getDay();
  if (dayOfWeek === 0 || dayOfWeek === 6) {
    return { success: false, error: "Bookings are only available Monday to Friday" };
  }

  const now = new Date().toISOString();
  const booking: Booking = {
    id: crypto.randomUUID(),
    booking_date: data.booking_date,
    status: "pending",
    customer_name: data.customer_name.trim(),
    contact_number: data.contact_number.trim(),
    email: data.email?.trim() || null,
    vehicle_rego: data.vehicle_rego.trim().toUpperCase(),
    vehicle_make: data.vehicle_make.trim(),
    vehicle_model: data.vehicle_model.trim(),
    vehicle_year: data.vehicle_year,
    kilometres: data.kilometres,
    service_type: data.service_type,
    notes: data.notes?.trim() || null,
    faults: data.faults?.trim() || null,
    estimated_price_min: data.estimated_price_min ?? null,
    estimated_price_max: data.estimated_price_max ?? null,
    admin_notes: null,
    created_at: now,
    updated_at: now,
  };

  const bookings = loadBookings();
  bookings.push(booking);
  saveBookings(bookings);

  return { success: true, booking };
}

export function respondToBooking(
  id: string,
  status: "accepted" | "denied",
  adminNotes?: string
): Booking | null {
  const bookings = loadBookings();
  const idx = bookings.findIndex((b) => b.id === id);
  if (idx === -1) return null;

  bookings[idx].status = status;
  bookings[idx].admin_notes = adminNotes || null;
  bookings[idx].updated_at = new Date().toISOString();
  saveBookings(bookings);

  return bookings[idx];
}
