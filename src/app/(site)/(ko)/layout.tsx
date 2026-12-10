import type { Metadata } from "next";
import { SITE, academyTitle } from "@/lib/site";
import Shell from "../Shell";

export const metadata: Metadata = {
  title: { default: `${academyTitle("ko")} · 어학당 2급 → TOPIK II 3급`, template: `%s · ${academyTitle("ko")}` },
  description: "한국 어학당 2급 우즈벡 학생을 위한 TOPIK II 3급 과정. 매일 저녁 7시 판서 강의 15분 · 문제 10개 · 단어 5개가 텔레그램으로 옵니다. 원장 검수.",
  robots: SITE.ready ? { index: true, follow: true } : { index: false },
  alternates: { languages: { ko: "/", uz: "/uz" } },
};

export default function KoLayout({ children }: { children: React.ReactNode }) {
  return <Shell lang="ko">{children}</Shell>;
}
