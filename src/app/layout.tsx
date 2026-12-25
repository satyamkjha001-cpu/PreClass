import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PreClass | Smart Learning Platform",
  description:
    "An intelligent learning platform built around prerequisite-based learning and revision.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode; }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
