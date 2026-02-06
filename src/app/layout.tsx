import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Book a Service — GGS Motor Vehicle Services",
  description: "Book your vehicle service online with GGS Motor Vehicle Services in Quairading, WA.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
