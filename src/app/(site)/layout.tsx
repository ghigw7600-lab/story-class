import "./site.css";

// 공개 홈페이지 묶음 — 실제 틀(머리·바닥)은 언어별 layout 에서 Shell 로 그림 ((ko)/layout.tsx · uz/layout.tsx)
export default function SiteRoot({ children }: { children: React.ReactNode }) {
  return children;
}
