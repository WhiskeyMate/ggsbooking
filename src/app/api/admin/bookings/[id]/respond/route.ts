import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { sendBookingStatusEmail } from "@/lib/email";

const ADMIN_PIN = process.env.ADMIN_PIN || "1234";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const pin = request.headers.get("x-admin-pin");
  if (pin !== ADMIN_PIN) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = await request.json();
  const { status, admin_notes } = body;

  if (!status || !["accepted", "denied"].includes(status)) {
    return NextResponse.json(
      { error: "Status must be 'accepted' or 'denied'" },
      { status: 400 }
    );
  }

  const db = getDb();
  const booking = db.prepare("SELECT * FROM bookings WHERE id = ?").get(id) as Record<string, unknown> | undefined;

  if (!booking) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }

  db.prepare(
    "UPDATE bookings SET status = ?, admin_notes = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(status, admin_notes || null, id);

  const updated = db.prepare("SELECT * FROM bookings WHERE id = ?").get(id) as Record<string, unknown>;

  // Send status email to customer (non-blocking)
  sendBookingStatusEmail(updated as never).catch((err) => {
    console.error("Failed to send booking status email:", err);
  });

  return NextResponse.json({
    message: `Booking ${status}`,
    booking: updated,
  });
}
