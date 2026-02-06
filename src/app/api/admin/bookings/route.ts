import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

const ADMIN_PIN = process.env.ADMIN_PIN || "1234";

function checkAuth(request: NextRequest): boolean {
  const pin = request.headers.get("x-admin-pin");
  return pin === ADMIN_PIN;
}

export async function GET(request: NextRequest) {
  if (!checkAuth(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const date = searchParams.get("date");

  const db = getDb();
  let query = "SELECT * FROM bookings WHERE 1=1";
  const params: string[] = [];

  if (status) {
    query += " AND status = ?";
    params.push(status);
  }
  if (date) {
    query += " AND booking_date = ?";
    params.push(date);
  }

  query += " ORDER BY booking_date ASC, created_at ASC";

  const bookings = db.prepare(query).all(...params);
  return NextResponse.json(bookings);
}
