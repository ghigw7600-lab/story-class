import Link from "next/link";
import { requireOwner } from "@/lib/session";
import { directContact } from "@/lib/questions";
import AdminTop from "../AdminTop";

// 설정 (2026-12-11) — 자주 안 바꾸는 것만
export const dynamic = "force-dynamic";

export default async function Settings() {
  await requireOwner();
  const dm = await directContact();
  return (
    <>
      <AdminTop />
      <div className="wrap">
        <h1>설정</h1>
        <div className="card">
          <p><b>원장 개인 텔레그램 (학생 질문 1:1)</b></p>
          <p>{dm ? `@${dm}` : "비어 있음"} <span className="muted">— 바꾸기: <Link href="/admin/lessons#contact">수업 › 매일 수업</Link></span></p>
        </div>
        <div className="card">
          <p><b>봇 연결 다시 하기</b></p>
          <p className="muted">봇이 답을 안 하거나 아래 [📚 Darslar] 버튼이 이상할 때만 누르세요. 웹훅·메뉴 버튼을 다시 등록해요.</p>
          <a className="btn" href="/api/bot/setup">🤖 봇 연결</a>
        </div>
        <div className="card">
          <p><b>채널 고정 메뉴</b></p>
          <p className="muted">TOPIK 일정 · 시험 접수(우즈벡/한국) · 수준 테스트 · 수업 안내</p>
          <Link className="btn" href="/admin/menu">채널 메뉴 열기</Link>
        </div>
      </div>
    </>
  );
}
