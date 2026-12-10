import Link from "next/link";
import { getMe } from "@/lib/session";
import { myClass, sLang, S } from "@/lib/student";
import StudentNav from "./StudentNav";
import "./student.css";

// 학생 화면 틀 (2026-12-10): PC는 위쪽 탭, 휴대폰은 아래 고정 탭 — 강의실 · 모의고사 · 오답노트 · 마이페이지
export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const me = await getMe();
  const L = me ? sLang(me) : "uz";
  const t = S[L];
  const cls = me && me.role !== "owner" ? await myClass(me.tg_id) : null;
  return (
    <div className="st" lang={L === "ko" ? "ko" : "uz"}>
      <a className="skip" href="#main">{t.skip}</a>
      <header className="st-head">
        <div className="st-in">
          <Link href="/class" className="st-logo" aria-label="Story TOPIK">
            <img src="/brand/logo-h.svg" alt="Story TOPIK" width={140} height={32} />
          </Link>
          {cls?.status === "active" ? <span className="st-cls">{cls.name}</span> : null}
          {me?.role === "owner" ? <Link href="/admin" className="st-admin">{t.admin}</Link> : null}
          <StudentNav labels={t.tabs} />
        </div>
      </header>
      <main id="main" className="st-main">{children}</main>
    </div>
  );
}
