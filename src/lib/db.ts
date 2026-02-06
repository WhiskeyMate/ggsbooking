import Database from "better-sqlite3";
import path from "path";

const DB_PATH = path.join(process.cwd(), "data", "bookings.db");

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!db) {
    const fs = require("fs");
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    db = new Database(DB_PATH);
    db.pragma("journal_mode = WAL");
    db.pragma("foreign_keys = ON");

    db.exec(`
      CREATE TABLE IF NOT EXISTS bookings (
        id TEXT PRIMARY KEY,
        booking_date TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        customer_name TEXT NOT NULL,
        contact_number TEXT NOT NULL,
        email TEXT,
        vehicle_rego TEXT NOT NULL,
        vehicle_make TEXT NOT NULL,
        vehicle_model TEXT NOT NULL,
        vehicle_year INTEGER NOT NULL,
        kilometres INTEGER NOT NULL,
        service_type TEXT NOT NULL,
        notes TEXT,
        faults TEXT,
        estimated_price_min REAL,
        estimated_price_max REAL,
        admin_notes TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings(booking_date);
      CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
    `);
  }

  return db;
}

export function getBookingsForDate(date: string) {
  const db = getDb();
  return db
    .prepare("SELECT * FROM bookings WHERE booking_date = ? ORDER BY created_at ASC")
    .all(date);
}

export function getBookingCountForDate(date: string): number {
  const db = getDb();
  const result = db
    .prepare(
      "SELECT COUNT(*) as count FROM bookings WHERE booking_date = ? AND status != 'denied'"
    )
    .get(date) as { count: number };
  return result.count;
}

export function getDateAvailability(startDate: string, endDate: string) {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT booking_date, COUNT(*) as count
       FROM bookings
       WHERE booking_date BETWEEN ? AND ? AND status != 'denied'
       GROUP BY booking_date`
    )
    .all(startDate, endDate) as { booking_date: string; count: number }[];

  const availability: Record<string, number> = {};
  for (const row of rows) {
    availability[row.booking_date] = row.count;
  }
  return availability;
}
