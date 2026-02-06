import { NextRequest, NextResponse } from "next/server";
import { getDb, getBookingCountForDate } from "@/lib/db";
import { getEstimate } from "@/lib/pricing";
import { sendNewBookingNotification } from "@/lib/email";
import { v4 as uuidv4 } from "uuid";

const MAX_BOOKINGS_PER_DAY = 3;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const {
      booking_date,
      customer_name,
      contact_number,
      email,
      vehicle_rego,
      vehicle_make,
      vehicle_model,
      vehicle_year,
      kilometres,
      service_type,
      notes,
      faults,
    } = body;

    // Validate required fields
    if (
      !booking_date ||
      !customer_name ||
      !contact_number ||
      !vehicle_rego ||
      !vehicle_make ||
      !vehicle_model ||
      !vehicle_year ||
      !kilometres ||
      !service_type
    ) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Validate date is in the future
    const bookingDate = new Date(booking_date + "T00:00:00");
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (bookingDate < today) {
      return NextResponse.json(
        { error: "Booking date must be in the future" },
        { status: 400 }
      );
    }

    // Check day is not Sunday (0) or Saturday (6)
    const dayOfWeek = bookingDate.getDay();
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      return NextResponse.json(
        { error: "Bookings are only available Monday to Friday" },
        { status: 400 }
      );
    }

    // Check availability
    const currentCount = getBookingCountForDate(booking_date);
    if (currentCount >= MAX_BOOKINGS_PER_DAY) {
      return NextResponse.json(
        { error: "This date is fully booked. Please select another date." },
        { status: 409 }
      );
    }

    // Get price estimate
    const estimate = getEstimate(service_type);

    const id = uuidv4();
    const db = getDb();

    db.prepare(
      `INSERT INTO bookings (id, booking_date, customer_name, contact_number, email,
        vehicle_rego, vehicle_make, vehicle_model, vehicle_year, kilometres,
        service_type, notes, faults, estimated_price_min, estimated_price_max)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      booking_date,
      customer_name.trim(),
      contact_number.trim(),
      email?.trim() || null,
      vehicle_rego.trim().toUpperCase(),
      vehicle_make.trim(),
      vehicle_model.trim(),
      parseInt(vehicle_year),
      parseInt(kilometres),
      service_type,
      notes?.trim() || null,
      faults?.trim() || null,
      estimate?.min || null,
      estimate?.max || null
    );

    const booking = db.prepare("SELECT * FROM bookings WHERE id = ?").get(id) as Record<string, unknown>;

    // Send email notification (non-blocking)
    sendNewBookingNotification(booking as never).catch((err) => {
      console.error("Failed to send booking notification email:", err);
    });

    return NextResponse.json(
      {
        message: "Booking request submitted successfully",
        booking: {
          id: booking.id,
          booking_date: booking.booking_date,
          status: booking.status,
          estimated_price_min: booking.estimated_price_min,
          estimated_price_max: booking.estimated_price_max,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Booking creation error:", error);
    return NextResponse.json(
      { error: "Failed to create booking" },
      { status: 500 }
    );
  }
}
