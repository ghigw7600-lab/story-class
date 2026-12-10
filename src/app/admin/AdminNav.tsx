"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

// 왼쪽 메뉴 — 묶음 이름 아래 화면 목록. 아래쪽에 학생 화면 · 홈페이지 · 로그아웃
type Item = { href: string; label: string; match?: string };
export const NAV: { group: string; items: Item[] }[] = [
  { group: "", items: [{ href: "/admin", label: "오늘 할 일" }] },
  { group: "수업", items: [{ href: "/admin/lessons", label: "매일 수업" }, { href: "/admin/classes", label: "반 · 입금", match: "/admin/class" }, { href: "/admin/past", label: "기출" }] },
  { group: "학생", items: [{ href: "/admin/leads", label: "관심 학생" }, { href: "/admin/announce", label: "공지" }] },
  { group: "채널", items: [
    { href: "/admin/menu", label: "채널 메뉴" }, { href: "/admin/auto", label: "자동 글" }, { href: "/admin/channel", label: "퀴즈" }, { href: "/admin/cards", label: "카드" },
    { href: "/admin/news", label: "소식" }, { href: "/admin/exams", label: "시험 일정" }, { href: "/admin/library", label: "자료실" },
  ] },
  { group: "설정", items: [{ href: "/admin/settings", label: "설정" }] },
];
const isOn = (path: string, it: Item) => (it.href === "/admin" ? path === "/admin" : path.startsWith(it.match ?? it.href));

export default function AdminNav() {
  const path = usePathname() || "/admin";
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const cur = NAV.flatMap((g) => g.items).find((it) => isOn(path, it));
  return (
    <>
      <header className="adm-bar">
        <Link href="/admin" className="adm-logo"><img src="/brand/logo-h.svg" alt="Story TOPIK" width={124} height={28} /></Link>
        <span className="adm-cur">{cur?.label ?? "관리"}</span>
        <button type="button" className="adm-menu" aria-expanded={open} aria-controls="adm-side" onClick={() => setOpen(!open)}>{open ? "닫기" : "메뉴"}</button>
      </header>
      <aside id="adm-side" className="adm-side" data-open={open}>
        <Link href="/admin" className="adm-logo side"><img src="/brand/logo-h.svg" alt="Story TOPIK" width={140} height={32} /><span>관리</span></Link>
        <nav aria-label="관리 메뉴">
          {NAV.map((g) => (
            <div key={g.group || "home"} className="adm-g">
              {g.group ? <p className="adm-gl">{g.group}</p> : null}
              {g.items.map((it) => (
                <Link key={it.href} href={it.href} aria-current={isOn(path, it) ? "page" : undefined}>{it.label}</Link>
              ))}
            </div>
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
