import { requireOwner } from "@/lib/session";
import { db } from "@/lib/db";
import { DRAFT, BTN_TEXT, FOLLOW_DRAFT, pendingFollow } from "@/lib/announce";
import AdminTop from "../AdminTop";
import { sendAnnounce, followNow, followCancel, followOnly } from "./actions";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export default async function AnnounceAdmin({ searchParams }: { searchParams: Promise<{ m?: string; e?: string; badge?: string; title?: string; sub?: string }> }) {
  await requireOwner();
  const sp = await searchParams;
  const badge = sp.badge ?? DRAFT.badge, title = sp.title ?? DRAFT.title, sub = sp.sub ?? DRAFT.sub;
  const { count: wait } = await db().from("bot_users").select("tg_id", { count: "exact", head: true }).not("waitlist_at", "is", null);
  const follow = await pendingFollow();
  const img = `/admin/announce/img?${new URLSearchParams({ badge, title, sub })}`;
  return (
    <>
      <AdminTop />
      <div className="wrap wide">
        {sp.m && <div className="notice ok">{sp.m}</div>}
        {sp.e && <div className="notice err">{sp.e}</div>}
        <h1>📣 공지 올리기</h1>
        <p className="muted">그림 카드 + 글 + 버튼을 채널(@storytopik)에 한 번에 올리고, 원하면 맨 위에 고정해요. 지금 수업 대기 명단: <b>{wait ?? 0}명</b></p>

        {follow?.text && (
          <div className="card">
            <b>⏰ 예약된 후속 글 — {follow.due.slice(5).replace("-", "/")} 20시</b> <span className="muted">(원래 공지에 답장으로)</span>
            <div className="pre" style={{ marginTop: 8 }}>{follow.text}</div>
            <div className="row" style={{ marginTop: 8 }}>
              <form action={followNow}><button className="btn small">지금 바로 올리기</button></form>
              <form action={followCancel}><button className="btn small">예약 취소</button></form>
            </div>
          </div>
        )}

        <div className="card">
          <h2 style={{ marginTop: 0 }}>그림 카드</h2>
          <form method="get" className="row" style={{ alignItems: "flex-start", flexWrap: "wrap" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img} alt="" width={300} height={300} style={{ borderRadius: 12 }} />
            <div className="grow">
              <label>빨간 배지<input className="input" name="badge" defaultValue={badge} /></label>
              <label>큰 제목 (줄 바꿈 = 엔터)<textarea className="input" name="title" rows={2} defaultValue={title} /></label>
              <label>아래 한 줄<input className="input" name="sub" defaultValue={sub} /></label>
              <button className="btn">그림 다시 보기</button>
            </div>
          </form>
        </div>

        <form action={sendAnnounce} className="card">
          <input type="hidden" name="badge" value={badge} />
          <input type="hidden" name="title" value={title} />
          <input type="hidden" name="sub" value={sub} />
          <label>글 (우즈벡어 — 학생이 읽는 말)<textarea className="input" name="text" rows={16} defaultValue={DRAFT.text} /></label>
          <label>버튼
            <select className="input" name="btn" defaultValue="wait">
              <option value="wait">{BTN_TEXT.wait} — 누르면 대기 명단 + 대표에게 알림</option>
              <option value="classes">{BTN_TEXT.classes} — 수업 화면(반 신청)</option>
              <option value="consult">{BTN_TEXT.consult} — 유학 상담 봇</option>
              <option value="reg">{BTN_TEXT.reg} — 봇의 TOPIK 접수 도우미</option>
              <option value="none">버튼 없음 (댓글 칸이 보임)</option>
            </select>
          </label>
          <label><input type="checkbox" name="image" defaultChecked /> 위 그림 카드 같이 올리기</label>
          <label><input type="checkbox" name="pin" defaultChecked /> 채널 맨 위에 고정 (지금 고정된 시험 일정표는 아래로 — 텔레그램은 여러 개 고정 가능)</label>
          <label><input type="checkbox" name="follow" defaultChecked /> 며칠 뒤 한 번 더 알리기 (후속 글)</label>
          <details className="fold">
            <summary>후속 글 보기·고치기</summary>
            <p className="muted">전체 공지는 하루 글 8~9개에 금방 묻혀요. 정해진 날 20시에 원래 공지에 <b>답장</b>으로 짧은 글이 올라가서 공지를 다시 위로 끌어올려요. 같은 버튼이 붙어요.</p>
            <label>며칠 뒤
              <select className="input" name="follow_days" defaultValue="3" style={{ maxWidth: 120 }}>
                {[2, 3, 4, 5, 7].map((d) => <option key={d} value={d}>{d}일 뒤</option>)}
              </select>
            </label>
            <label>후속 글 (한 가지만 짧게 — 예: 누구를 위한 수업인지, 수업 예시)<textarea className="input" name="follow_text" rows={12} defaultValue={FOLLOW_DRAFT} /></label>
          </details>
          <div className="row"><span className="grow" /><button className="btn primary">📣 채널에 올리기</button></div>
        </form>
        {!follow?.text && (
          <details className="fold card">
            <summary>이미 올린 공지에 후속 글만 예약하기</summary>
            <form action={followOnly}>
              <label>공지 글 링크 (채널 글 길게 눌러 [링크 복사] — 예: https://t.me/storytopik/123, 비우면 답장 없이)<input className="input" name="link" placeholder="https://t.me/storytopik/123" /></label>
              <div className="row">
                <label>언제<select className="input" name="follow_days" defaultValue="0" style={{ maxWidth: 140 }}>{[0, 1, 2, 3, 4, 5].map((d) => <option key={d} value={d}>{d ? `${d}일 뒤` : "오늘"} 20시</option>)}</select></label>
                <label>버튼<select className="input" name="btn" defaultValue="wait"><option value="wait">{BTN_TEXT.wait}</option><option value="classes">{BTN_TEXT.classes}</option><option value="none">없음</option></select></label>
              </div>
              <label>후속 글<textarea className="input" name="follow_text" rows={12} defaultValue={FOLLOW_DRAFT} /></label>
              <button className="btn primary">⏰ 예약</button>
            </form>
          </details>
        )}
        <p className="muted">글을 1024자보다 길게 쓰면 그림이 먼저, 글(버튼 포함)이 바로 다음에 올라가요.</p>
      </div>
    </>
  );
}
