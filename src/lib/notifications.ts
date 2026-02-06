import emailjs from "@emailjs/browser";
import type { Booking } from "./store";

// EmailJS configuration — set these in your environment or replace directly
const EMAILJS_SERVICE_ID = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID || "";
const EMAILJS_PUBLIC_KEY = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY || "";
const EMAILJS_NEW_BOOKING_TEMPLATE = process.env.NEXT_PUBLIC_EMAILJS_NEW_BOOKING_TEMPLATE || "";
const EMAILJS_STATUS_TEMPLATE = process.env.NEXT_PUBLIC_EMAILJS_STATUS_TEMPLATE || "";

// Webhook URL for SMS notifications (Twilio, Make.com, Zapier, etc.)
const SMS_WEBHOOK_URL = process.env.NEXT_PUBLIC_SMS_WEBHOOK_URL || "";

const BUSINESS_NAME = "GGS Motor Vehicle Services";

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

function formatDate(dateStr: string): string {
  return new Date(dateStr + "T00:00:00").toLocaleDateString("en-AU", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function isEmailConfigured(): boolean {
  return !!(EMAILJS_SERVICE_ID && EMAILJS_PUBLIC_KEY && EMAILJS_NEW_BOOKING_TEMPLATE);
}

function isSmsConfigured(): boolean {
  return !!SMS_WEBHOOK_URL;
}

/**
 * Notify the business about a new booking request.
 * Sends email via EmailJS + SMS via webhook.
 */
export async function notifyNewBooking(booking: Booking): Promise<void> {
  const serviceLabel = SERVICE_LABELS[booking.service_type] || booking.service_type;
  const date = formatDate(booking.booking_date);
  const priceRange =
    booking.estimated_price_min && booking.estimated_price_max
      ? `$${booking.estimated_price_min} – $${booking.estimated_price_max}`
      : "N/A";

  // Email notification
  if (isEmailConfigured()) {
    try {
      await emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_NEW_BOOKING_TEMPLATE,
        {
          business_name: BUSINESS_NAME,
          customer_name: booking.customer_name,
          contact_number: booking.contact_number,
          customer_email: booking.email || "Not provided",
          booking_date: date,
          vehicle: `${booking.vehicle_year} ${booking.vehicle_make} ${booking.vehicle_model}`,
          vehicle_rego: booking.vehicle_rego,
          kilometres: booking.kilometres.toLocaleString(),
          service_type: serviceLabel,
          price_estimate: priceRange,
          faults: booking.faults || "None noted",
          notes: booking.notes || "None",
        },
        EMAILJS_PUBLIC_KEY
      );
    } catch (err) {
      console.error("EmailJS notification failed:", err);
    }
  }

  // SMS notification via webhook
  if (isSmsConfigured()) {
    try {
      await fetch(SMS_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "new_booking",
          message: `New booking request from ${booking.customer_name} for ${date}. ${serviceLabel} - ${booking.vehicle_year} ${booking.vehicle_make} ${booking.vehicle_model} (${booking.vehicle_rego}). Contact: ${booking.contact_number}`,
          booking,
        }),
      });
    } catch (err) {
      console.error("SMS webhook failed:", err);
    }
  }
}

/**
 * Notify the customer that their booking was accepted or denied.
 * Sends email via EmailJS + SMS via webhook.
 */
export async function notifyBookingStatus(booking: Booking): Promise<void> {
  const serviceLabel = SERVICE_LABELS[booking.service_type] || booking.service_type;
  const date = formatDate(booking.booking_date);
  const isAccepted = booking.status === "accepted";
  const statusText = isAccepted ? "Confirmed" : "Unable to Be Accommodated";
  const priceRange =
    isAccepted && booking.estimated_price_min && booking.estimated_price_max
      ? `$${booking.estimated_price_min} – $${booking.estimated_price_max} (estimate only, not a binding quote)`
      : "";

  // Email to customer
  if (isEmailConfigured() && EMAILJS_STATUS_TEMPLATE && booking.email) {
    try {
      await emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_STATUS_TEMPLATE,
        {
          business_name: BUSINESS_NAME,
          customer_name: booking.customer_name,
          booking_date: date,
          status: booking.status,
          status_text: statusText,
          vehicle: `${booking.vehicle_year} ${booking.vehicle_make} ${booking.vehicle_model} (${booking.vehicle_rego})`,
          service_type: serviceLabel,
          price_estimate: priceRange,
          admin_notes: booking.admin_notes || "",
          message: isAccepted
            ? "Please arrive at the workshop in Quairading on the morning of your booking date. If you need to reschedule, please contact us as soon as possible."
            : "We apologise for the inconvenience. Please try booking an alternative date or contact us directly.",
          to_email: booking.email,
        },
        EMAILJS_PUBLIC_KEY
      );
    } catch (err) {
      console.error("EmailJS status notification failed:", err);
    }
  }

  // SMS to customer via webhook
  if (isSmsConfigured()) {
    const smsMessage = isAccepted
      ? `Hi ${booking.customer_name}, your booking with ${BUSINESS_NAME} on ${date} has been confirmed. ${serviceLabel}. Est: ${priceRange || "TBC"}. See you then!`
      : `Hi ${booking.customer_name}, unfortunately your booking with ${BUSINESS_NAME} on ${date} could not be accommodated. Please try another date or contact us.`;

    try {
      await fetch(SMS_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "booking_status",
          to: booking.contact_number,
          message: smsMessage,
          booking,
        }),
      });
    } catch (err) {
      console.error("SMS webhook failed:", err);
    }
  }
}
