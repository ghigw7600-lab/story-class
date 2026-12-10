import type { Metadata } from "next";
import { SITE, academyTitle } from "@/lib/site";
import Shell from "../Shell";

export const metadata: Metadata = {
  title: { default: `${academyTitle("uz")} · TOPIK II 3-daraja`, template: `%s · ${academyTitle("uz")}` },
  description: "Koreyadagi til markazlarida 2-darajadagi o‘quvchilar uchun TOPIK II 3-daraja dasturi. Har kuni soat 19:00 da 15 daqiqalik doska darsi, 10 ta savol va 5 ta so‘z Telegramga keladi.",
  robots: SITE.ready ? { index: true, follow: true } : { index: false },
  alternates: { languages: { ko: "/", uz: "/uz" } },
};

export default function UzLayout({ children }: { children: React.ReactNode }) {
  return <Shell lang="uz">{children}</Shell>;
}
