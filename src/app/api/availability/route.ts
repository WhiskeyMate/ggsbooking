import { NextRequest, NextResponse } from "next/server";
import { getDateAvailability } from "@/lib/db";

const MAX_BOOKINGS_PER_DAY = 3;

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const start = searchParams.get("start");
  const end = searchParams.get("end");

  if (!start || !end) {
    return NextResponse.json(
      { error: "start and end query params required" },
      { status: 400 }
    );
  }

  const availability = getDateAvailability(start, end);

  // Build response: each date with its slots remaining
  const result: Record<string, { booked: number; remaining: number; available: boolean }> = {};

  // Generate all dates in range
  const current = new Date(start + "T00:00:00");
  const endDate = new Date(end + "T00:00:00");

  while (current <= endDate) {
    const dateStr = current.toISOString().split("T")[0];
    const booked = availability[dateStr] || 0;
    const dayOfWeek = current.getDay();
    const isWeekday = dayOfWeek !== 0 && dayOfWeek !== 6;

    result[dateStr] = {
      booked,
      remaining: isWeekday ? MAX_BOOKINGS_PER_DAY - booked : 0,
      available: isWeekday && booked < MAX_BOOKINGS_PER_DAY,
    };

    current.setDate(current.getDate() + 1);
  }

  return NextResponse.json(result);
}
