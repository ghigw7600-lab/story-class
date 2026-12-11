"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Lang } from "@/lib/site";

const ITEMS: Record<Lang, { href: string; label: string }[]> = {
  ko: [
    { href: "/#day", label: "수업 방식" },
    { href: "/#price", label: "수강료" },
    { href: "/level", label: "수준 테스트" },
    { href: "/about", label: "학원 소개" },
  ],
  uz: [
    { href: "/uz#day", label: "Dars qanday" },
    { href: "/uz#price", label: "Narx" },
    { href: "/uz/level", label: "Daraja testi" },
    { href: "/uz/about", label: "Biz haqimizda" },
  ],
};

// 한국어 ↔ 우즈벡어 같은 페이지로 (개인정보처리방침·약관은 한국어만 → 우즈벡어 첫 화면으로)
const KO_ONLY = ["/privacy", "/terms"];
function counterpart(path: string, lang: Lang) {
  if (lang === "uz") return path.replace(/^\/uz/, "") || "/";
  return KO_ONLY.includes(path) ? "/uz" : path === "/" ? "/uz" : `/uz${path}`;
}

export default function Nav({ lang }: { lang: Lang }) {
  const path = usePathname();
  return (
    <nav className="s-nav" aria-label={lang === "ko" ? "주 메뉴" : "Asosiy menyu"}>
      {ITEMS[lang].map((i) => (
        <Link key={i.href} href={i.href} aria-current={!i.href.includes("#") && path === i.href ? "page" : undefined}>
          {i.label}
        </Link>
      ))}
      <Link className="s-langsw" href={counterpart(path, lang)} hrefLang={lang === "ko" ? "uz" : "ko"} lang={lang === "ko" ? "uz" : "ko"}>
        {lang === "ko" ? "O‘zbekcha" : "한국어"}
      </Link>
    </nav>
  );
}
