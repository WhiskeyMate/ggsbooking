"use client";

import { useState, useEffect, useCallback } from "react";

interface Booking {
  id: string;
  booking_date: string;
  status: string;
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

const SERVICE_LABELS: Record<string, string> = {
  "minor-service": "Minor Service",
  "major-service": "Major/Logbook Service",
  "brake-service": "Brake Service",
  "transmission-service": "Transmission Service",
  "cooling-system": "Cooling System Service",
  "diagnostic": "Diagnostic Check",
  "pre-purchase": "Pre-Purchase Inspection",
  "general-repair": "General Repair",
};

export default function AdminPage() {
  const [pin, setPin] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [authError, setAuthError] = useState("");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filter, setFilter] = useState<string>("pending");
  const [loading, setLoading] = useState(false);
  const [respondingId, setRespondingId] = useState<string | null>(null);
  const [adminNotes, setAdminNotes] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    const params = filter ? `?status=${filter}` : "";
    const res = await fetch(`/api/admin/bookings${params}`, {
      headers: { "x-admin-pin": pin },
    });
    if (res.ok) {
      const data = await res.json();
      setBookings(data);
    }
    setLoading(false);
  }, [pin, filter]);

  useEffect(() => {
    if (authenticated) fetchBookings();
  }, [authenticated, filter, fetchBookings]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    const res = await fetch("/api/admin/bookings?status=pending", {
      headers: { "x-admin-pin": pin },
    });
    if (res.ok) {
      setAuthenticated(true);
    } else {
      setAuthError("Invalid PIN");
    }
  };

  const handleRespond = async (id: string, status: "accepted" | "denied") => {
    setRespondingId(id);
    const res = await fetch(`/api/admin/bookings/${id}/respond`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-admin-pin": pin,
      },
      body: JSON.stringify({ status, admin_notes: adminNotes }),
    });

    if (res.ok) {
      setAdminNotes("");
      setExpandedId(null);
      fetchBookings();
    }
    setRespondingId(null);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr + "T00:00:00").toLocaleDateString("en-AU", {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const statusBadge = (status: string) => {
    const colors: Record<string, string> = {
      pending: "bg-yellow-100 text-yellow-800",
      accepted: "bg-green-100 text-green-800",
      denied: "bg-red-100 text-red-800",
    };
    return (
      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${colors[status] || "bg-gray-100 text-gray-800"}`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center p-4">
        <form onSubmit={handleLogin} className="bg-white rounded-2xl shadow-lg p-8 max-w-sm w-full">
          <h1 className="text-2xl font-bold text-gray-800 mb-2 text-center">Admin Login</h1>
          <p className="text-gray-500 text-sm mb-6 text-center">
            Enter your PIN to access the booking dashboard
          </p>
          {authError && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-lg mb-4 text-sm">
              {authError}
            </div>
          )}
          <input
            type="password"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="Enter PIN"
            className="w-full border border-gray-300 rounded-lg px-4 py-3 mb-4 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-center text-2xl tracking-widest"
            autoFocus
          />
          <button
            type="submit"
            className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition-colors font-medium"
          >
            Login
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <header className="bg-white shadow-sm border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Booking Dashboard</h1>
            <p className="text-gray-500 text-sm">GGS Motor Vehicle Services</p>
          </div>
          <button
            onClick={() => {
              setAuthenticated(false);
              setPin("");
            }}
            className="text-gray-500 hover:text-gray-700 text-sm font-medium"
          >
            Logout
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        {/* Filter tabs */}
        <div className="flex gap-2 mb-6">
          {[
            { value: "pending", label: "Pending" },
            { value: "accepted", label: "Accepted" },
            { value: "denied", label: "Denied" },
            { value: "", label: "All" },
          ].map((f) => (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === f.value
                  ? "bg-blue-600 text-white"
                  : "bg-white text-gray-600 hover:bg-gray-50 border border-gray-200"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="text-center py-12 text-gray-500">Loading bookings...</div>
        ) : bookings.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <p className="text-gray-500">No {filter || ""} bookings found</p>
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.map((booking) => (
              <div key={booking.id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                {/* Summary row */}
                <button
                  onClick={() => setExpandedId(expandedId === booking.id ? null : booking.id)}
                  className="w-full p-4 sm:p-5 flex items-center gap-4 text-left hover:bg-gray-50 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-1">
                      <span className="font-semibold text-gray-900">{booking.customer_name}</span>
                      {statusBadge(booking.status)}
                    </div>
                    <div className="text-sm text-gray-500 flex flex-wrap gap-x-4 gap-y-1">
                      <span>{formatDate(booking.booking_date)}</span>
                      <span>{booking.vehicle_year} {booking.vehicle_make} {booking.vehicle_model}</span>
                      <span>{booking.vehicle_rego}</span>
                      <span>{SERVICE_LABELS[booking.service_type] || booking.service_type}</span>
                    </div>
                  </div>
                  <svg
                    className={`w-5 h-5 text-gray-400 transition-transform ${expandedId === booking.id ? "rotate-180" : ""}`}
                    fill="none" stroke="currentColor" viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {/* Expanded details */}
                {expandedId === booking.id && (
                  <div className="border-t border-gray-100 p-4 sm:p-5 bg-gray-50">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
                      <div>
                        <p className="text-xs text-gray-500 uppercase font-semibold">Contact</p>
                        <p className="text-gray-900">{booking.contact_number}</p>
                        {booking.email && <p className="text-gray-600 text-sm">{booking.email}</p>}
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 uppercase font-semibold">Vehicle</p>
                        <p className="text-gray-900">
                          {booking.vehicle_year} {booking.vehicle_make} {booking.vehicle_model}
                        </p>
                        <p className="text-gray-600 text-sm">Rego: {booking.vehicle_rego}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 uppercase font-semibold">Kilometres</p>
                        <p className="text-gray-900">{booking.kilometres.toLocaleString()} km</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 uppercase font-semibold">Service</p>
                        <p className="text-gray-900">{SERVICE_LABELS[booking.service_type] || booking.service_type}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 uppercase font-semibold">Estimated Price</p>
                        <p className="text-gray-900">
                          {booking.estimated_price_min && booking.estimated_price_max
                            ? `$${booking.estimated_price_min} – $${booking.estimated_price_max}`
                            : "—"}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 uppercase font-semibold">Submitted</p>
                        <p className="text-gray-900 text-sm">{new Date(booking.created_at).toLocaleString("en-AU")}</p>
                      </div>
                    </div>

                    {booking.faults && (
                      <div className="mb-4">
                        <p className="text-xs text-gray-500 uppercase font-semibold mb-1">Faults / Issues</p>
                        <p className="text-gray-700 bg-white rounded-lg p-3 border border-gray-200 text-sm">
                          {booking.faults}
                        </p>
                      </div>
                    )}

                    {booking.notes && (
                      <div className="mb-4">
                        <p className="text-xs text-gray-500 uppercase font-semibold mb-1">Customer Notes</p>
                        <p className="text-gray-700 bg-white rounded-lg p-3 border border-gray-200 text-sm">
                          {booking.notes}
                        </p>
                      </div>
                    )}

                    {booking.admin_notes && (
                      <div className="mb-4">
                        <p className="text-xs text-gray-500 uppercase font-semibold mb-1">Admin Notes</p>
                        <p className="text-gray-700 bg-white rounded-lg p-3 border border-gray-200 text-sm">
                          {booking.admin_notes}
                        </p>
                      </div>
                    )}

                    {booking.status === "pending" && (
                      <div className="border-t border-gray-200 pt-4 mt-4">
                        <div className="mb-3">
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Response Notes <span className="text-gray-400">(optional, sent to customer)</span>
                          </label>
                          <textarea
                            rows={2}
                            value={adminNotes}
                            onChange={(e) => setAdminNotes(e.target.value)}
                            className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none"
                            placeholder="Add a note for the customer..."
                          />
                        </div>
                        <div className="flex gap-3">
                          <button
                            onClick={() => handleRespond(booking.id, "accepted")}
                            disabled={respondingId === booking.id}
                            className="flex-1 bg-green-600 text-white py-2.5 rounded-lg hover:bg-green-700 transition-colors font-medium text-sm disabled:opacity-50"
                          >
                            {respondingId === booking.id ? "..." : "Accept Booking"}
                          </button>
                          <button
                            onClick={() => handleRespond(booking.id, "denied")}
                            disabled={respondingId === booking.id}
                            className="flex-1 bg-red-600 text-white py-2.5 rounded-lg hover:bg-red-700 transition-colors font-medium text-sm disabled:opacity-50"
                          >
                            {respondingId === booking.id ? "..." : "Deny Booking"}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
