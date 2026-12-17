"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

// 관리 메뉴 (2026-12-11 개편): 14개 → 6개. 예전 화면들은 각 메뉴 안의 '작은 탭'으로 (SECTIONS)
type Item = { href: string; label: string; match?: string };
export const SECTIONS: { label: string; href: string; items: Item[] }[] = [
  { label: "오늘", href: "/admin", items: [{ href: "/admin", label: "오늘" }] },
  { label: "수업", href: "/admin/lessons", items: [{ href: "/admin/lessons", label: "매일 수업" }] },
  { label: "학생", href: "/admin/students", items: [{ href: "/admin/students", label: "수강생" }, { href: "/admin/ledger", label: "결제 장부" }, { href: "/admin/leads", label: "관심 학생" }] },
  { label: "반", href: "/admin/classes", items: [{ href: "/admin/classes", label: "반", match: "/admin/class" }] },
  { label: "채널", href: "/admin/auto", items: [
    { href: "/admin/auto", label: "자동 운영" }, { href: "/admin/news", label: "소식" }, { href: "/admin/announce", label: "공지" },
    { href: "/admin/channel", label: "퀴즈" }, { href: "/admin/cards", label: "아침 카드" }, { href: "/admin/menu", label: "고정 메뉴" },
  ] },
  { label: "설정", href: "/admin/settings", items: [
    { href: "/admin/settings", label: "연락처·신청 규칙" }, { href: "/admin/exams", label: "시험 일정" }, { href: "/admin/library", label: "자료실" }, { href: "/admin/past", label: "기출 해설" },
  ] },
];
const itemOn = (path: string, it: Item) => (it.href === "/admin" ? path === "/admin" : path.startsWith(it.match ?? it.href));
const sectionOf = (path: string) => SECTIONS.find((s) => s.items.some((it) => itemOn(path, it))) ?? SECTIONS[0];

export default function AdminNav() {
  const path = usePathname() || "/admin";
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const cur = sectionOf(path);
  return (
    <>
      <header className="adm-bar">
        <Link href="/admin" className="adm-logo"><img src="/brand/logo-h.svg" alt="Story TOPIK" width={124} height={28} /></Link>
        <span className="adm-cur">{cur.label}</span>
        <button type="button" className="adm-menu" aria-expanded={open} aria-controls="adm-side" onClick={() => setOpen(!open)}>{open ? "닫기" : "메뉴"}</button>
      </header>
      <aside id="adm-side" className="adm-side" data-open={open}>
        <Link href="/admin" className="adm-logo side"><img src="/brand/logo-h.svg" alt="Story TOPIK" width={140} height={32} /><span>관리</span></Link>
        <nav aria-label="관리 메뉴">
          {SECTIONS.map((s) => (
            <Link key={s.href} href={s.href} aria-current={s === cur ? "page" : undefined}>{s.label}</Link>
          ))}
        </nav>
        <div className="adm-foot">
          <Link href="/class">학생 화면 보기</Link>
          <Link href="/?home=1">홈페이지 보기</Link>
          <form action="/api/auth/logout" method="post"><button type="submit">로그아웃</button></form>
        </div>
      </aside>
      {open ? <button type="button" className="adm-dim" aria-label="메뉴 닫기" onClick={() => setOpen(false)} /> : null}
    </>
  );
}

/** 메뉴 안 작은 탭 (화면이 2개 이상인 메뉴만) — layout에서 본문 위에 */
export function AdminSub() {
  const path = usePathname() || "/admin";
  const s = sectionOf(path);
  if (s.items.length < 2) return null;
  return (
    <nav className="adm-sub" aria-label={`${s.label} 화면`}>
      {s.items.map((it) => (
        <Link key={it.href} href={it.href} aria-current={itemOn(path, it) ? "page" : undefined}>{it.label}</Link>
      ))}
    </nav>
  );
}
