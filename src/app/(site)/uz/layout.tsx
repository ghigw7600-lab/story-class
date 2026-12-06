import type { Metadata } from "next";
import { SITE, academyTitle } from "@/lib/site";
import Shell from "../Shell";

export const metadata: Metadata = {
  title: { default: `${academyTitle("uz")} · Onlayn koreys tili va TOPIK`, template: `%s · ${academyTitle("uz")}` },
  description: "O‘zbekistonlik o‘quvchilar uchun Zoom orqali jonli koreys tili va TOPIK darslari. Yozilish va davomat — Telegram orqali.",
  robots: SITE.ready ? { index: true, follow: true } : { index: false },
  alternates: { languages: { ko: "/", uz: "/uz" } },
};

export default function UzLayout({ children }: { children: React.ReactNode }) {
  return <Shell lang="uz">{children}</Shell>;
}
