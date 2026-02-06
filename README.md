# GGS Motor Vehicle Services — Online Booking

Service booking web app for GGS Motor Vehicle Services in Quairading, WA. Customers select a date, fill in their vehicle details, and submit a booking request. The business admin reviews and accepts or denies each booking.

## Features

- **Calendar booking** — Interactive calendar with real-time availability (max 3 bookings per day, weekdays only)
- **Vehicle details form** — Registration number, make, model, year, kilometres, faults, and notes
- **Service types** — Minor service, major/logbook service, brake service, transmission, cooling system, diagnostic, pre-purchase inspection, general repair
- **Estimated pricing** — Non-binding price estimates shown per service type
- **Admin dashboard** (`/admin`) — PIN-protected; view, accept, or deny bookings with optional response notes
- **Responsive design** — Works on desktop and mobile

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) for the customer booking page.
Open [http://localhost:3000/admin](http://localhost:3000/admin) for the admin dashboard (default PIN: `1234`).

## GitHub Pages Deployment

This project is configured for static deployment to GitHub Pages.

### Setup

1. In your GitHub repo, go to **Settings > Pages**
2. Under **Source**, select **GitHub Actions**
3. Push to `main` — the workflow in `.github/workflows/deploy.yml` will build and deploy automatically

The site will be available at `https://<username>.github.io/ggsbooking/`

### How it works

- `next.config.ts` uses `output: "export"` to generate static HTML
- `basePath` and `assetPrefix` are set to `/<repo-name>` in production
- All data is stored in the browser's `localStorage` (no server required)
- The `REPO_NAME` environment variable is automatically set by the GitHub Actions workflow

## Project Structure

```
src/
  app/
    page.tsx              # Customer booking page (calendar + form)
    admin/page.tsx        # Admin dashboard (accept/deny bookings)
    layout.tsx            # Root layout
    globals.css           # Tailwind CSS
  lib/
    store.ts              # Client-side data store (localStorage)
    pricing.ts            # Service types and estimated pricing
    db.ts                 # SQLite database layer (for server deployment)
    email.ts              # Nodemailer notifications (for server deployment)
```

## Configuration

Copy `.env.example` to `.env.local` to configure email notifications (for server deployments):

| Variable | Description |
|----------|-------------|
| `ADMIN_PIN` | PIN for admin dashboard login (default: `1234`) |
| `SMTP_HOST` | SMTP server host |
| `SMTP_PORT` | SMTP server port |
| `SMTP_USER` | SMTP username |
| `SMTP_PASS` | SMTP password |
| `BUSINESS_EMAIL` | Email to receive new booking notifications |
| `BUSINESS_NAME` | Business name shown in emails |
| `NEXT_PUBLIC_APP_URL` | App URL for email links |

## Tech Stack

- [Next.js](https://nextjs.org) 16 (App Router, static export)
- [Tailwind CSS](https://tailwindcss.com) v4
- [TypeScript](https://www.typescriptlang.org)
- localStorage for client-side persistence
- SQLite + Nodemailer available for server deployment
