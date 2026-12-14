import Link from "next/link";
import { SITE, type Lang } from "@/lib/site";
import Nav from "./Nav";
import V from "./V";

const T = {
  ko: {
    skip: "본문 바로가기", cta: "수강 신청", courses: "교습과정·교습비", teachers: "강사 소개", terms: "이용약관", privacy: "개인정보처리방침", refund: "환불 기준", login: "수강생 로그인",
    reg: "학원 등록번호", regPending: `등록 신청 중 (${SITE.office})`, founder: "설립·운영자", biz: "상호", bizNo: "사업자등록번호",
    addr: "주소", phone: "전화", email: "이메일", officer: "개인정보 보호책임자", koOnly: "",
  },
  uz: {
    skip: "Asosiy qismga o‘tish", cta: "Darsga yozilish", courses: "Dastur va narx", teachers: "O‘qituvchilar", terms: "Foydalanish shartlari", privacy: "Shaxsiy ma’lumotlar siyosati", refund: "Pulni qaytarish", login: "O‘quvchi kabineti",
    reg: "Ro‘yxat raqami", regPending: "Ro‘yxatdan o‘tkazish jarayonida", founder: "Rahbar", biz: "Kompaniya", bizNo: "Biznes raqami",
    addr: "Manzil", phone: "Telefon", email: "Email", officer: "Ma’lumotlar uchun mas’ul", koOnly: " (koreys tilida)",
  },
};

// 공개 홈페이지 공통 틀 — 머리(메뉴·언어 전환·수강 신청) · 본문 · 바닥(학원·사업자 정보)
export default function Shell({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  const t = T[lang];
  const home = lang === "uz" ? "/uz" : "/";
  const p = lang === "uz" ? "/uz" : "";
  const name = lang === "uz" ? SITE.academyNameUz : SITE.academyName;
  return (
    <div className="s" lang={lang}>
      <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" />
      <a className="skip" href="#main">{t.skip}</a>
      <header className="s-head">
        <div className="s-in">
          <Link href={home} className="s-logo" aria-label={`${SITE.brand} — ${lang === "uz" ? "bosh sahifa" : "처음으로"}`}>
            <img src="/brand/logo-h.svg" width="124" height="32" alt={SITE.brand} />
          </Link>
          <Nav lang={lang} />
          <a className="s-btn sm s-login" href={`${home}#price`}>{t.cta}</a>
        </div>
      </header>

      <main id="main">{children}</main>

      <footer className="s-foot">
        <div className="s-foot-card">
          <div className="s-in">
            <p className="s-foot-mark">{SITE.brand}</p>
            <div className="s-foot-top">
              <span className="name"><V v={name} need="학원 이름" /></span>
              <div className="links">
                <Link href={`${p}/courses`}>{t.courses}</Link>
                <Link href={`${p}/teachers`}>{t.teachers}</Link>
                <Link href="/terms" hrefLang="ko">{t.terms}{t.koOnly}</Link>
                <Link href="/privacy" hrefLang="ko" className="strong">{t.privacy}{t.koOnly}</Link>
                <Link href={`${p}/courses#refund`}>{t.refund}</Link>
                <Link href="/login">{t.login}</Link>
              </div>
            </div>
            <dl>
              <div><dt>{t.reg}</dt><dd>{SITE.regNo || t.regPending}</dd></div>
              <div><dt>{t.founder}</dt><dd>{SITE.owner}</dd></div>
              <div><dt>{t.biz}</dt><dd>{SITE.bizName} ({SITE.bizBrand})</dd></div>
              <div><dt>{t.bizNo}</dt><dd>{SITE.bizNo}</dd></div>
              <div><dt>{t.addr}</dt><dd><V v={SITE.address} need="주소" /></dd></div>
              <div><dt>{t.phone}</dt><dd><V v={SITE.phone} need="전화" /></dd></div>
              <div><dt>{t.email}</dt><dd><V v={SITE.email} need="이메일" /></dd></div>
              <div><dt>{t.officer}</dt><dd><V v={SITE.privacyOfficer} need="책임자" /></dd></div>
            </dl>
            <p className="copy">© 2026 {SITE.brand} · {SITE.bizBrand}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
