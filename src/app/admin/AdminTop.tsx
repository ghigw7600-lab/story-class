"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

// 원장 화면 위쪽 (2026-12-11 정리): 1줄 = 이름 · [관리|학생 화면|홈페이지] 전환 · 로그아웃
// 2줄 = 묶음 5개(오늘 · 수업 · 학생 · 채널 · 설정) / 3줄 = 그 묶음 안의 화면 (2개 이상일 때만)
type Sub = { href: string; label: string; match?: string; plain?: boolean };
const GROUPS: { key: string; icon: string; label: string; subs: Sub[] }[] = [
  { key: "today", icon: "🏠", label: "오늘", subs: [{ href: "/admin", label: "오늘 할 일" }] },
  { key: "lesson", icon: "📘", label: "수업", subs: [
    { href: "/admin/lessons", label: "매일 수업" }, { href: "/admin/classes", label: "반·입금", match: "/admin/class" }, { href: "/admin/past", label: "기출" },
  ] },
  { key: "student", icon: "🙋", label: "학생", subs: [{ href: "/admin/leads", label: "관심 학생" }, { href: "/admin/announce", label: "공지" }] },
  { key: "channel", icon: "📢", label: "채널", subs: [
    { href: "/admin/menu", label: "채널 메뉴" }, { href: "/admin/auto", label: "자동 글" }, { href: "/admin/channel", label: "퀴즈" }, { href: "/admin/cards", label: "카드" },
    { href: "/admin/news", label: "소식" }, { href: "/admin/exams", label: "시험 일정" }, { href: "/admin/library", label: "자료실" },
  ] },
  { key: "settings", icon: "⚙️", label: "설정", subs: [{ href: "/admin/settings", label: "설정" }] },
];

const on = (path: string, s: Sub) => (s.href === "/admin" ? path === "/admin" : path.startsWith(s.match ?? s.href));

export default function AdminTop() {
  const path = usePathname() || "/admin";
  const g = GROUPS.find((x) => x.subs.some((s) => on(path, s))) ?? GROUPS[0];
  return (
    <header className="atop">
      <div className="atop-row">
        <Link href="/admin" className="atop-brand">Story TOPIK <span>· 관리</span></Link>
        <nav className="atop-sw" aria-label="화면 전환">
          <Link href="/admin" aria-current="page">관리</Link>
          <Link href="/class">학생 화면</Link>
          <Link href="/?home=1">홈페이지</Link>
        </nav>
        <form action="/api/auth/logout" method="post"><button className="atop-out">로그아웃</button></form>
      </div>
      <nav className="atop-tabs" aria-label="관리 메뉴">
        {GROUPS.map((x) => (
          <Link key={x.key} href={x.subs[0].href} className={`atop-tab${x.key === g.key ? " on" : ""}`}>
            <span className="i">{x.icon}</span><span className="l">{x.label}</span>
          </Link>
        ))}
      </nav>
      {g.subs.length > 1 ? (
        <nav className="atop-sub" aria-label={g.label}>
          {g.subs.map((s) => (
            <Link key={s.href} href={s.href} className={on(path, s) ? "on" : ""}>{s.label}</Link>
          ))}
        </nav>
      ) : null}
    </header>
  );
}
