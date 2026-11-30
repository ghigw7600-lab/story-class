import { requireOwner } from "@/lib/session";
import { db } from "@/lib/db";
import { CARD_COLS4, type Card } from "@/lib/cards";
import { archiveChannel } from "@/lib/past";
import AdminTop from "../AdminTop";
import Uploader from "./Uploader";
import { postPastNow, rejectPast } from "./actions";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export default async function PastAdmin({ searchParams }: { searchParams: Promise<{ m?: string; e?: string }> }) {
  await requireOwner();
  const { m, e } = await searchParams;
  const archive = await archiveChannel();
  const { data, error } = await db().from("daily_cards").select(CARD_COLS4).eq("kind", "past").in("status", ["draft", "approved", "posted"]).order("status").order("sort").order("id");
  const list = (data ?? []) as unknown as Card[];
  const ready = (c: Card) => !!c.photo_file_id && (c.tag !== "listening" || !!c.audio_file_id);
  const waiting = list.filter((c) => c.status !== "posted");
  return (
    <>
      <AdminTop />
      <div className="wrap wide">
        {m && <div className="notice ok">{m}</div>}
        {e && <div className="notice err">{e}</div>}
        {error && <div className="notice err">Supabase에서 <b>0010_past.sql</b>을 먼저 실행해 주세요.</div>}
        <h1>📝 기출 1문제 해설</h1>
        <div className="card">
          <p style={{ marginTop: 0 }}>공개 기출(국립국제교육원)에서 <b>한 문제씩</b> 잘라 출처와 함께 올려요. 화·목 14시(한국 18시) 문제 → 같은 날 20시(한국 자정) 정답·해설.</p>
          <p className="muted">파일 원본은 <b>비공개 보관 채널</b>에만 두고, 그 채널 주소는 학생에게 알리지 않아요.</p>
          <p><b>보관 채널:</b> {archive ? `🟢 연결됨 (${archive})` : "⚪ 아직 없음 — 비공개 채널을 만들고 @storykorean_bot을 관리자로 넣은 뒤, 그 채널 글 하나를 봇에게 전달하세요."}</p>
        </div>

        <h2>그림·음원 올리기</h2>
        <div className="card">
          <p className="muted" style={{ marginTop: 0 }}>Claude가 준 파일을 한꺼번에 고르세요. 파일 이름(예: 102-II-L-15.png / .mp3)으로 글과 자동으로 짝지어져요.</p>
          <Uploader />
        </div>

        <h2>대기 ({waiting.length}개 · 올릴 준비 {waiting.filter(ready).length}개)</h2>
        {waiting.map((c) => (
          <form className="card" key={c.id}>
            <input type="hidden" name="id" value={c.id} />
            <div className="row">
              <div className="grow">
                <b>{c.question}</b> <span className="muted">· {c.asset_key}</span><br />
                <span className="muted">그림 {c.photo_file_id ? "✅" : "⬜"}{c.tag === "listening" ? ` · 음원 ${c.audio_file_id ? "✅" : "⬜"}` : ""}</span>
              </div>
              <button className="btn" formAction={rejectPast}>버리기</button>
              <button className="btn" formAction={postPastNow} disabled={!ready(c)}>지금 올리기</button>
            </div>
          </form>
        ))}
        <p className="muted">올린 것: {list.filter((c) => c.status === "posted").length}개</p>
      </div>
    </>
  );
}
