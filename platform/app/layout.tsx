import type { Metadata } from "next";
import "./globals.css";
import { appConfig } from "@/lib/config";

const description = "Thank the person who served you with a note, and a tip if you like. Scan a QR code or tap a card. No app needed.";

export const metadata: Metadata = {
  metadataBase: new URL(appConfig.appUrl),
  title: "GratiFi: thank the people who serve you",
  description,
  openGraph: { title: "GratiFi", description, siteName: "GratiFi", type: "website" }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
