"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

// 탭 4개. 같은 줄 아이콘 세트(선 1.8, 24px). 수업 화면(/lesson)·단어(/words→복습)는 각 탭, 수강신청(/home)은 내 정보 탭으로 표시
const I = {
  class: <path d="M3 5.5C3 4.7 3.7 4 4.5 4H10a2 2 0 0 1 2 2v14a1.5 1.5 0 0 0-1.5-1.5h-6A1.5 1.5 0 0 1 3 17V5.5ZM21 5.5c0-.8-.7-1.5-1.5-1.5H14a2 2 0 0 0-2 2v14a1.5 1.5 0 0 1 1.5-1.5h6c.8 0 1.5-.7 1.5-1.5V5.5Z" />,
  test: <><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4V3h6v1M9 12l2 2 4-4" /></>,
  review: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M9.5 9.5l5 5M14.5 9.5l-5 5" /></>,
  my: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6" /></>,
};

export default function StudentNav({ labels }: { labels: { class: string; test: string; review: string; my: string } }) {
  const path = usePathname() || "";
  const cur = path.startsWith("/test") ? "test" : path.startsWith("/review") ? "review" : path.startsWith("/my") || path.startsWith("/home") ? "my" : "class";
  const tabs = [["class", "/class"], ["test", "/test"], ["review", "/review"], ["my", "/my"]] as const;
  return (
    <nav className="st-tabs" aria-label="Menu">
      {tabs.map(([k, href]) => (
        <Link key={k} href={href} aria-current={cur === k ? "page" : undefined}>
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{I[k]}</svg>
          <span>{labels[k]}</span>
        </Link>
      ))}
    </nav>
  );
}
