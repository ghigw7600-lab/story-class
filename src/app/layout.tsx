import "./globals.css";
import type { Metadata, Viewport } from "next";

export const metadata: Metadata = { title: "Story TOPIK", robots: { index: false }, icons: { icon: "/brand/icon.png" } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uz">
      <body>{children}</body>
    </html>
  );
}
