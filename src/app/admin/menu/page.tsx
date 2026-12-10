import { requireOwner } from "@/lib/session";
import { getSetting } from "@/lib/settings";
import { menuText, menuKeyboard } from "@/lib/channelmenu";
import { CHANNEL } from "@/lib/channel";
import AdminTop from "../AdminTop";
import { postMenu } from "./actions";

// 채널 고정 메뉴 미리보기 · 올리기 (2026-12-11)
export const dynamic = "force-dynamic";

export default async function MenuPage({ searchParams }: { searchParams: Promise<{ m?: string; e?: string }> }) {
  await requireOwner();
  const { m, e } = await searchParams;
  const posted = Number(await getSetting("channel_menu_msg", "0"));
  const kb = menuKeyboard().inline_keyboard;
  return (
    <>
      <AdminTop />
      <div className="wrap">
        {m && <div className="notice ok">{m}</div>}
        {e && <div className="notice err">{e}</div>}
        <h1>채널 메뉴 ({CHANNEL})</h1>
        <p className="muted">채널에 처음 들어온 학생이 가장 먼저 보는 고정 글이에요. 시험 접수는 우즈벡(topiktashkec.uz)과 한국(topik.go.kr) 접수처가 달라서 버튼을 나눴어요. 우즈벡어 문구는 현지인 확인 필요.</p>
        <div className="card">
          <p style={{ whiteSpace: "pre-wrap", margin: 0 }}>{menuText()}</p>
          <div style={{ display: "grid", gap: 6, marginTop: 12 }}>
            {kb.map(([b]) => <a key={b.text} className="btn" href={b.url} target="_blank" rel="noopener">{b.text}</a>)}
          </div>
        </div>
        <form action={postMenu}>
          <button className="btn primary big">{posted ? "📌 채널 메뉴 글 고치기 (지금 내용으로)" : "📌 채널에 올리고 고정하기"}</button>
        </form>
        <p className="muted">{posted ? `이미 올린 글(#${posted})을 고치고 고정을 유지해요. 새 글을 올리지 않아요.` : "누르면 바로 채널에 올라가고 맨 위에 고정돼요."}</p>
      </div>
    </>
  );
}
