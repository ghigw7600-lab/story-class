import "./site.css";
import Link from "next/link";
import type { Metadata } from "next";
import { SITE, botLink } from "@/lib/site";
import Nav from "./Nav";
import V from "./V";

export const metadata: Metadata = {
  title: { default: `${SITE.academyName} · ${SITE.brand}`, template: `%s · ${SITE.academyName}` },
  description: "우즈베키스탄·키르기스스탄 학생을 위한 Zoom 실시간 온라인 한국어·TOPIK 수업. 수강신청과 출석은 텔레그램으로.",
  robots: SITE.ready ? { index: true, follow: true } : { index: false },
};

// 공개 홈페이지 공통 틀 — 머리(메뉴) · 본문 · 바닥(학원 정보)
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="s" lang="ko">
      <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" />
      <a className="skip" href="#main">본문 바로가기</a>
      <header className="s-head">
        <div className="s-in">
          <Link href="/" className="s-logo">
            <b>{SITE.brand}</b>
            <span>{SITE.academyName}</span>
          </Link>
          <Nav />
          <a className="s-btn primary sm s-login" href={botLink()}>수강 신청</a>
        </div>
      </header>

      <main id="main">{children}</main>

      <footer className="s-foot">
        <div className="s-in">
          <div className="s-foot-top">
            <span className="name">{SITE.academyName}</span>
            <div className="links">
              <Link href="/terms">이용약관</Link>
              <Link href="/privacy" className="strong">개인정보처리방침</Link>
              <Link href="/courses#refund">환불 기준</Link>
              <Link href="/login">수강생 로그인</Link>
            </div>
          </div>
          <dl>
            <div><dt>학원 등록번호</dt><dd>{SITE.regNo || `등록 신청 중 (${SITE.office})`}</dd></div>
            <div><dt>설립·운영자</dt><dd><V v={SITE.owner} need="대표자" /></dd></div>
            <div><dt>사업자등록번호</dt><dd><V v={SITE.bizNo} need="사업자번호" /></dd></div>
            <div><dt>주소</dt><dd><V v={SITE.address} need="주소" /></dd></div>
            <div><dt>전화</dt><dd><V v={SITE.phone} need="전화" /></dd></div>
            <div><dt>이메일</dt><dd><V v={SITE.email} need="이메일" /></dd></div>
            <div><dt>개인정보 보호책임자</dt><dd><V v={SITE.privacyOfficer} need="책임자" /></dd></div>
            <div><dt>운영</dt><dd>{SITE.operator}</dd></div>
          </dl>
          <p className="copy">© 2026 {SITE.brand} · {SITE.operator}</p>
        </div>
      </footer>
    </div>
  );
}
