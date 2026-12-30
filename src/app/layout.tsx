import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Medical Referral System",
  description: "Operational referral coordination",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
