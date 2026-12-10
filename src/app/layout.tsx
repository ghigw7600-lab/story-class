import "./globals.css";
import type { Metadata, Viewport } from "next";

export const metadata: Metadata = { title: "Story TOPIK", robots: { index: false }, icons: { icon: "/brand/icon.png" } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uz">
      <head>
        {/* 홈페이지·학생 화면·관리 화면 공통 글꼴 */}
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" />
      </head>
      <body>{children}</body>
    </html>
  );
}
