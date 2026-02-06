import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: parseInt(process.env.SMTP_PORT || "587"),
  secure: process.env.SMTP_SECURE === "true",
  auth: {
    user: process.env.SMTP_USER || "",
    pass: process.env.SMTP_PASS || "",
  },
});

const BUSINESS_EMAIL = process.env.BUSINESS_EMAIL || "";
const BUSINESS_NAME = process.env.BUSINESS_NAME || "GGS Motor Vehicle Services";
const FROM_EMAIL = process.env.SMTP_FROM || process.env.SMTP_USER || "";

interface BookingData {
  id: string;
  customer_name: string;
  contact_number: string;
  email?: string;
  vehicle_rego: string;
  vehicle_make: string;
  vehicle_model: string;
  vehicle_year: number;
  kilometres: number;
  service_type: string;
  booking_date: string;
  notes?: string;
  faults?: string;
  estimated_price_min?: number;
  estimated_price_max?: number;
}

export async function sendNewBookingNotification(booking: BookingData) {
  if (!BUSINESS_EMAIL || !FROM_EMAIL) {
    console.warn("Email not configured — skipping notification. Set SMTP_* and BUSINESS_EMAIL env vars.");
    return;
  }

  const formattedDate = new Date(booking.booking_date + "T00:00:00").toLocaleDateString("en-AU", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const adminUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/admin`;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #1e40af;">New Booking Request</h2>
      <p>A new service booking has been submitted.</p>

      <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
        <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Date</td>
            <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${formattedDate}</td></tr>
        <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Customer</td>
            <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${booking.customer_name}</td></tr>
        <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Contact</td>
            <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${booking.contact_number}</td></tr>
        ${booking.email ? `<tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Email</td>
            <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${booking.email}</td></tr>` : ""}
        <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Vehicle</td>
            <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${booking.vehicle_year} ${booking.vehicle_make} ${booking.vehicle_model}</td></tr>
        <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Rego</td>
            <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${booking.vehicle_rego}</td></tr>
        <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Kilometres</td>
            <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${booking.kilometres.toLocaleString()} km</td></tr>
        <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Service</td>
            <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${booking.service_type}</td></tr>
        ${booking.notes ? `<tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Notes</td>
            <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${booking.notes}</td></tr>` : ""}
        ${booking.faults ? `<tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Faults</td>
            <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${booking.faults}</td></tr>` : ""}
      </table>

      <p><a href="${adminUrl}" style="display: inline-block; background: #1e40af; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">Review in Admin Dashboard</a></p>
    </div>
  `;

  await transporter.sendMail({
    from: `"${BUSINESS_NAME}" <${FROM_EMAIL}>`,
    to: BUSINESS_EMAIL,
    subject: `New Booking Request — ${booking.customer_name} — ${formattedDate}`,
    html,
  });
}

export async function sendBookingStatusEmail(booking: BookingData & { status: string; admin_notes?: string }) {
  if (!booking.email || !FROM_EMAIL) return;

  const formattedDate = new Date(booking.booking_date + "T00:00:00").toLocaleDateString("en-AU", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const isAccepted = booking.status === "accepted";
  const statusText = isAccepted ? "Confirmed" : "Unable to Be Accommodated";
  const statusColor = isAccepted ? "#16a34a" : "#dc2626";

  const priceRange =
    booking.estimated_price_min && booking.estimated_price_max
      ? `<p style="margin-top: 16px; padding: 12px; background: #f0fdf4; border-radius: 6px;">
           <strong>Estimated Price Range:</strong> $${booking.estimated_price_min} – $${booking.estimated_price_max}<br/>
           <small style="color: #6b7280;">This is an estimate only and is not a binding quote.</small>
         </p>`
      : "";

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: ${statusColor};">Booking ${statusText}</h2>
      <p>Hi ${booking.customer_name},</p>
      <p>Your service booking for <strong>${formattedDate}</strong> has been <strong style="color: ${statusColor};">${booking.status}</strong>.</p>

      <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
        <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Vehicle</td>
            <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${booking.vehicle_year} ${booking.vehicle_make} ${booking.vehicle_model} (${booking.vehicle_rego})</td></tr>
        <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Service</td>
            <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${booking.service_type}</td></tr>
      </table>

      ${isAccepted ? priceRange : ""}

      ${booking.admin_notes ? `<p><strong>Message from ${BUSINESS_NAME}:</strong><br/>${booking.admin_notes}</p>` : ""}

      ${isAccepted
        ? `<p>Please arrive at the workshop in Quairading on the morning of your booking date. If you need to reschedule, please contact us as soon as possible.</p>`
        : `<p>We apologise for the inconvenience. Please try booking an alternative date or contact us directly.</p>`
      }

      <p style="color: #6b7280; font-size: 14px; margin-top: 24px;">
        ${BUSINESS_NAME}<br/>
        Quairading, WA
      </p>
    </div>
  `;

  await transporter.sendMail({
    from: `"${BUSINESS_NAME}" <${FROM_EMAIL}>`,
    to: booking.email,
    subject: `Booking ${statusText} — ${formattedDate} — ${BUSINESS_NAME}`,
    html,
  });
}
