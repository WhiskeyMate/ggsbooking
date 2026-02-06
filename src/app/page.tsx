"use client";

import { useState, useEffect, useCallback } from "react";
import { getDateAvailability, createBooking } from "@/lib/store";
import { getServiceTypes } from "@/lib/pricing";
import { notifyNewBooking } from "@/lib/notifications";

interface ServiceType {
  value: string;
  label: string;
  estimate: string;
}

interface Availability {
  [date: string]: {
    booked: number;
    remaining: number;
    available: boolean;
  };
}

const CURRENT_YEAR = new Date().getFullYear();
const VEHICLE_YEARS = Array.from({ length: 50 }, (_, i) => CURRENT_YEAR + 1 - i);

export default function BookingPage() {
  const [step, setStep] = useState<"calendar" | "form" | "success">("calendar");
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [availability, setAvailability] = useState<Availability>({});
  const [serviceTypes, setServiceTypes] = useState<ServiceType[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [bookingResult, setBookingResult] = useState<{
    id: string;
    estimated_price_min?: number;
    estimated_price_max?: number;
  } | null>(null);

  const [form, setForm] = useState({
    customer_name: "",
    contact_number: "",
    email: "",
    vehicle_rego: "",
    vehicle_make: "",
    vehicle_model: "",
    vehicle_year: String(CURRENT_YEAR),
    kilometres: "",
    service_type: "",
    notes: "",
    faults: "",
  });

  const refreshAvailability = useCallback((month: Date) => {
    const year = month.getFullYear();
    const m = month.getMonth();
    const start = new Date(year, m, 1).toISOString().split("T")[0];
    const end = new Date(year, m + 1, 0).toISOString().split("T")[0];
    const data = getDateAvailability(start, end);
    setAvailability((prev) => ({ ...prev, ...data }));
  }, []);

  useEffect(() => {
    refreshAvailability(currentMonth);
  }, [currentMonth, refreshAvailability]);

  useEffect(() => {
    setServiceTypes(getServiceTypes());
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");

    const estimate = serviceTypes.find((s) => s.value === form.service_type);
    const priceMatch = estimate?.estimate.match(/\$(\d+)\s*[–-]\s*\$(\d+)/);

    const result = createBooking({
      booking_date: selectedDate,
      customer_name: form.customer_name,
      contact_number: form.contact_number,
      email: form.email || undefined,
      vehicle_rego: form.vehicle_rego,
      vehicle_make: form.vehicle_make,
      vehicle_model: form.vehicle_model,
      vehicle_year: parseInt(form.vehicle_year),
      kilometres: parseInt(form.kilometres),
      service_type: form.service_type,
      notes: form.notes || undefined,
      faults: form.faults || undefined,
      estimated_price_min: priceMatch ? parseInt(priceMatch[1]) : undefined,
      estimated_price_max: priceMatch ? parseInt(priceMatch[2]) : undefined,
    });

    if (!result.success) {
      setError(result.error);
      setSubmitting(false);
      return;
    }

    setBookingResult({
      id: result.booking.id,
      estimated_price_min: result.booking.estimated_price_min ?? undefined,
      estimated_price_max: result.booking.estimated_price_max ?? undefined,
    });

    // Send notifications (non-blocking)
    notifyNewBooking(result.booking).catch(() => {});

    setStep("success");
    setSubmitting(false);
  };

  const updateForm = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  // Calendar rendering
  const renderCalendar = () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const cells: React.ReactNode[] = [];

    // Empty cells before first day
    for (let i = 0; i < firstDay; i++) {
      cells.push(<div key={`empty-${i}`} className="h-12" />);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      const dateStr = date.toISOString().split("T")[0];
      const isPast = date < today;
      const isWeekend = date.getDay() === 0 || date.getDay() === 6;
      const avail = availability[dateStr];
      const isAvailable = !isPast && !isWeekend && (!avail || avail.available);
      const remaining = avail ? avail.remaining : 3;
      const isSelected = dateStr === selectedDate;

      let bgClass = "bg-white hover:bg-blue-50 border-gray-200 cursor-pointer";
      if (isPast || isWeekend) {
        bgClass = "bg-gray-100 text-gray-400 border-gray-100 cursor-not-allowed";
      } else if (!isAvailable) {
        bgClass = "bg-red-50 text-red-400 border-red-200 cursor-not-allowed";
      } else if (isSelected) {
        bgClass = "bg-blue-600 text-white border-blue-600 cursor-pointer";
      }

      cells.push(
        <button
          key={day}
          type="button"
          disabled={!isAvailable}
          onClick={() => {
            setSelectedDate(dateStr);
            setError("");
          }}
          className={`h-12 sm:h-16 rounded-lg border text-sm font-medium flex flex-col items-center justify-center transition-colors ${bgClass}`}
        >
          <span>{day}</span>
          {!isPast && !isWeekend && (
            <span className={`text-[10px] ${isSelected ? "text-blue-100" : isAvailable ? "text-green-600" : "text-red-400"}`}>
              {isAvailable ? `${remaining} left` : "Full"}
            </span>
          )}
        </button>
      );
    }

    const monthLabel = currentMonth.toLocaleDateString("en-AU", {
      month: "long",
      year: "numeric",
    });

    return (
      <div>
        <div className="flex items-center justify-between mb-4">
          <button
            type="button"
            onClick={() => setCurrentMonth(new Date(year, month - 1, 1))}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h3 className="text-lg font-semibold text-gray-800">{monthLabel}</h3>
          <button
            type="button"
            onClick={() => setCurrentMonth(new Date(year, month + 1, 1))}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
        <div className="grid grid-cols-7 gap-1 mb-2">
          {dayNames.map((d) => (
            <div key={d} className="text-center text-xs font-semibold text-gray-500 py-2">
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">{cells}</div>
      </div>
    );
  };

  if (step === "success") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Booking Request Submitted</h2>
          <p className="text-gray-600 mb-4">
            Your booking for{" "}
            <strong>
              {new Date(selectedDate + "T00:00:00").toLocaleDateString("en-AU", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </strong>{" "}
            has been received.
          </p>
          {bookingResult?.estimated_price_min && bookingResult?.estimated_price_max && (
            <div className="bg-blue-50 rounded-lg p-4 mb-4">
              <p className="text-sm text-blue-800 font-medium">Estimated Price Range</p>
              <p className="text-2xl font-bold text-blue-900">
                ${bookingResult.estimated_price_min} – ${bookingResult.estimated_price_max}
              </p>
              <p className="text-xs text-blue-600 mt-1">
                This is an estimate only and is not a binding quote.
              </p>
            </div>
          )}
          <p className="text-sm text-gray-500 mb-6">
            We will review your booking and confirm via email or phone shortly.
          </p>
          <button
            onClick={() => {
              setStep("calendar");
              setSelectedDate("");
              setForm({
                customer_name: "",
                contact_number: "",
                email: "",
                vehicle_rego: "",
                vehicle_make: "",
                vehicle_model: "",
                vehicle_year: String(CURRENT_YEAR),
                kilometres: "",
                service_type: "",
                notes: "",
                faults: "",
              });
              setBookingResult(null);
            }}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors font-medium"
          >
            Make Another Booking
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-100">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
            GGS Motor Vehicle Services
          </h1>
          <p className="text-gray-500 mt-1">Quairading, WA — Book your service online</p>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* Progress indicator */}
        <div className="flex items-center justify-center mb-8 gap-4">
          <div className={`flex items-center gap-2 ${step === "calendar" ? "text-blue-600" : "text-gray-400"}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${step === "calendar" ? "bg-blue-600 text-white" : "bg-green-500 text-white"}`}>
              {step === "form" ? "✓" : "1"}
            </div>
            <span className="text-sm font-medium hidden sm:inline">Select Date</span>
          </div>
          <div className="w-12 h-px bg-gray-300" />
          <div className={`flex items-center gap-2 ${step === "form" ? "text-blue-600" : "text-gray-400"}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${step === "form" ? "bg-blue-600 text-white" : "bg-gray-200 text-gray-500"}`}>
              2
            </div>
            <span className="text-sm font-medium hidden sm:inline">Your Details</span>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        {step === "calendar" && (
          <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8">
            <h2 className="text-xl font-semibold text-gray-800 mb-1">Choose a Date</h2>
            <p className="text-gray-500 text-sm mb-6">
              Select an available weekday. Maximum 3 bookings per day.
            </p>
            {renderCalendar()}

            {selectedDate && (
              <div className="mt-6 flex justify-end">
                <button
                  onClick={() => setStep("form")}
                  className="bg-blue-600 text-white px-8 py-3 rounded-lg hover:bg-blue-700 transition-colors font-medium text-lg"
                >
                  Continue
                </button>
              </div>
            )}
          </div>
        )}

        {step === "form" && (
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Selected date banner */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-center justify-between">
              <div>
                <p className="text-sm text-blue-600 font-medium">Selected Date</p>
                <p className="text-blue-900 font-semibold">
                  {new Date(selectedDate + "T00:00:00").toLocaleDateString("en-AU", {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStep("calendar")}
                className="text-blue-600 hover:text-blue-800 text-sm font-medium underline"
              >
                Change
              </button>
            </div>

            {/* Contact Details */}
            <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Contact Details</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.customer_name}
                    onChange={(e) => updateForm("customer_name", e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    placeholder="John Smith"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Contact Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={form.contact_number}
                    onChange={(e) => updateForm("contact_number", e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    placeholder="0412 345 678"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email Address <span className="text-gray-400">(for booking confirmation)</span>
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => updateForm("email", e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    placeholder="john@example.com"
                  />
                </div>
              </div>
            </div>

            {/* Vehicle Details */}
            <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Vehicle Details</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Registration Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.vehicle_rego}
                    onChange={(e) => updateForm("vehicle_rego", e.target.value.toUpperCase())}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none uppercase"
                    placeholder="1ABC234"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Year <span className="text-red-500">*</span>
                  </label>
                  <select
                    required
                    value={form.vehicle_year}
                    onChange={(e) => updateForm("vehicle_year", e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white"
                  >
                    {VEHICLE_YEARS.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Make <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.vehicle_make}
                    onChange={(e) => updateForm("vehicle_make", e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    placeholder="Toyota"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Model <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.vehicle_model}
                    onChange={(e) => updateForm("vehicle_model", e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    placeholder="HiLux"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Kilometres <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={form.kilometres}
                    onChange={(e) => updateForm("kilometres", e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    placeholder="85000"
                  />
                </div>
              </div>
            </div>

            {/* Service Details */}
            <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Service Details</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Service Type <span className="text-red-500">*</span>
                  </label>
                  <select
                    required
                    value={form.service_type}
                    onChange={(e) => updateForm("service_type", e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white"
                  >
                    <option value="">Select a service...</option>
                    {serviceTypes.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label} — {s.estimate} (est.)
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-gray-500 mt-1">
                    Prices shown are estimates only and are not binding quotes.
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Faults / Issues Requiring Attention
                  </label>
                  <textarea
                    rows={3}
                    value={form.faults}
                    onChange={(e) => updateForm("faults", e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none"
                    placeholder="e.g. Squeaking brakes, engine warning light on, oil leak..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Additional Notes
                  </label>
                  <textarea
                    rows={3}
                    value={form.notes}
                    onChange={(e) => updateForm("notes", e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none"
                    placeholder="Any other information we should know..."
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-4 justify-between">
              <button
                type="button"
                onClick={() => setStep("calendar")}
                className="px-6 py-3 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors font-medium"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="bg-blue-600 text-white px-8 py-3 rounded-lg hover:bg-blue-700 transition-colors font-medium text-lg disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? "Submitting..." : "Submit Booking Request"}
              </button>
            </div>
          </form>
        )}
      </main>

      <footer className="max-w-4xl mx-auto px-4 py-8 text-center text-sm text-gray-400">
        <p>GGS Motor Vehicle Services — Quairading, WA</p>
        <p className="mt-1">All prices shown are estimates only and are not binding quotes.</p>
      </footer>
    </div>
  );
}
