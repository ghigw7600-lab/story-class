import type { Metadata } from "next";
import { SITE, academyTitle } from "@/lib/site";
import Shell from "../Shell";

export const metadata: Metadata = {
  title: { default: `${academyTitle("ko")} · 온라인 한국어·TOPIK`, template: `%s · ${academyTitle("ko")}` },
  description: "우즈베키스탄 학생을 위한 Zoom 실시간 온라인 한국어·TOPIK 수업. 수강 신청과 출석은 텔레그램으로.",
  robots: SITE.ready ? { index: true, follow: true } : { index: false },
  alternates: { languages: { ko: "/", uz: "/uz" } },
};

export default function KoLayout({ children }: { children: React.ReactNode }) {
  return <Shell lang="ko">{children}</Shell>;
}
