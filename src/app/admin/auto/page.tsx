import { requireOwner } from "@/lib/session";
import { db } from "@/lib/db";
import { autoApprove, pastOn } from "@/lib/settings";
import { CARD_COLS2, CARD_COLS3, type Card } from "@/lib/cards";
import { stock, KIND_KO, STUDY_TAGS, MISTAKE_TAGS, INFO_TAGS } from "@/lib/autopilot";
import { listeningState } from "@/lib/listening";
import { hasManager } from "@/lib/manager";
import { igStatus } from "@/lib/instagram";
import { toggleAuto, togglePast, rejectItem, saveItem, postNow } from "./actions";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const FUN_KO: Record<string, string> = { kpop: "K-pop 표현", drama: "드라마 표현", real: "교과서 vs 실제", proverb: "속담", balance: "밸런스 게임", food: "메뉴판 읽기", tongue: "발음 챌린지", emoji: "이모지 단어 퀴즈", culture: "한국 문화 퀴즈" };
const MSG: Record<string, string> = {
  on: "자동 승인을 켰어요 — 창고의 글이 승인 없이 순서대로 올라가요.", off: "자동 승인을 껐어요 — 채널 › 아침 카드에서 승인한 것만 올라가요.",
  rejected: "버렸어요 (안 올라가요).", saved: "고친 내용을 저장했어요.", posted: "채널에 올렸어요.",
  paston: "기출 원문 올리기를 켰어요 (목요일 14시).", pastoff: "기출 원문 올리기를 껐어요 — 새로 쓴 문제만 올라가요.",
};

// 한 주 편성 (타슈켄트 시간) — 바꾸면 src/lib/autopilot.ts 도 같이
const HOURS = ["08시", "10시 (알림)", "12시", "14시", "16시", "18시 (알림)", "20시 (알림)", "21시"];
const WEEK: [string, ...string[]][] = [
  ["월", "아침 퀴즈", "표현 카드", "소식 / 정보", "쓰기 연습", "오답노트", "3급 퀴즈 + 해설", "참여 질문", "이모지·문화 퀴즈"],
  ["화", "아침 퀴즈", "표현 카드 + 투표", "소식 / 정보", "듣기 (녹음 없으면 읽기)", "문법·어휘", "3급 퀴즈 + 해설", "자료실 모음", "K-pop·드라마·실제 한국어"],
  ["수", "아침 퀴즈", "표현 카드", "소식 / 정보", "쓰기 연습", "오답노트", "3급 퀴즈 + 해설", "참여 질문", "이모지·문화 퀴즈"],
  ["목", "아침 퀴즈", "표현 카드", "소식 / 정보", "읽기 지문 문제", "문법·어휘", "3급 퀴즈 + 해설", "수업 모집", "밸런스·메뉴판·발음"],
  ["금", "아침 퀴즈", "표현 카드 + 투표", "소식 / 정보", "쓰기 연습", "오답노트", "3급 퀴즈 + 해설", "참여 질문", "K-pop·드라마·실제 한국어"],
  ["토", "아침 퀴즈", "표현 카드", "소식 / 정보", "읽기 지문 문제", "문법·어휘", "3급 퀴즈 + 해설", "참여 질문 (첫 토 = 유학 상담)", "밸런스·메뉴판·발음"],
  ["일", "아침 퀴즈", "표현 카드", "소식 / 정보", "재미", "문법·어휘", "주간 정답 모음", "밸런스·메뉴판·발음", "이모지·문화 퀴즈"],
];
const TAG_KO: Record<string, string> = { grammar: "문법", word: "어휘", tip: "TOPIK 요령", mistake: "오답노트", topikinfo: "TOPIK 정보", korea: "한국 생활", study: "한국 유학" };
const SECTIONS: { title: string; kind: string; tags?: string[] }[] = [
  { title: "오답노트", kind: "tip", tags: MISTAKE_TAGS }, { title: "정보 글 (TOPIK·한국 생활·유학)", kind: "tip", tags: INFO_TAGS },
  { title: "문법·어휘·요령", kind: "tip", tags: STUDY_TAGS }, { title: "쓰기 연습", kind: "writing" }, { title: "참여 질문", kind: "question" },
];

function FunFields({ c }: { c: Card }) {
  if (c.tag === "balance") return <>
    <label>질문 (우즈벡어)<input className="input" name="question" defaultValue={c.question ?? ""} /></label>
    <label>선택지 (한 줄에 하나)<textarea className="input" name="options" rows={3} defaultValue={(c.options ?? []).join("\n")} /></label>
  </>;
  if (c.tag === "emoji" || c.tag === "culture") return <>
    <label>질문 (우즈벡어)<input className="input" name="question" defaultValue={c.question ?? ""} /></label>
    <label>선택지 (한 줄에 하나)<textarea className="input" name="options" rows={4} defaultValue={(c.options ?? []).join("\n")} /></label>
    <label>정답 (선택지와 똑같이)<input className="input" name="answer" defaultValue={c.answer ?? ""} /></label>
    <label>해설 (우즈벡어, 200자까지)<textarea className="input" name="note_uz" rows={2} defaultValue={c.note_uz ?? ""} /></label>
  </>;
  if (c.tag === "food") return <>
    <label>가게 이름 (한국어)<input className="input" name="question" defaultValue={c.question ?? ""} /></label>
    <label>메뉴 (한 줄에 &quot;이름 | 가격&quot;)<textarea className="input" name="body_ko" rows={5} defaultValue={c.body_ko ?? ""} /></label>
  </>;
  return <>
    <label>표현 (한국어)<input className="input" name="expr_ko" defaultValue={c.expr_ko ?? ""} /></label>
    <label>뜻 (우즈벡어)<input className="input" name="meaning_uz" defaultValue={c.meaning_uz ?? ""} /></label>
    <label>설명 (우즈벡어)<textarea className="input" name="body_uz" rows={5} defaultValue={c.body_uz ?? ""} /></label>
  </>;
}

function Item({ c }: { c: Card }) {
  return (
    <form className="card" id={`i${c.id}`}>
      <input type="hidden" name="id" value={c.id} />
      <div className="row" style={{ alignItems: "flex-start" }}>
        {(c.kind === "writing" || (c.kind === "fun" && c.tag === "food")) && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/admin/auto/img/${c.id}?v=${encodeURIComponent((c.body_ko ?? "").slice(0, 40))}`} alt="" width={220} height={220} style={{ borderRadius: 12, flexShrink: 0 }} />
        )}
        <div className="grow">
          {c.status === "approved" && <span className="badge ok">승인됨</span>} <span className="muted">#{c.id}{c.tag ? ` · ${FUN_KO[c.tag] ?? TAG_KO[c.tag] ?? c.tag}` : ""}</span>
          {c.kind === "fun" ? <FunFields c={c} /> : <>
          {c.kind === "question" && <label>질문 (우즈벡어)<input className="input" name="question" defaultValue={c.question ?? ""} /></label>}
          {c.kind !== "question" && <label>{c.kind === "writing" ? "문제 글 (한국어, ㉠ ㉡ 빈칸)" : "제목 (한국어)"}<textarea className="input" name="body_ko" rows={c.kind === "writing" ? 4 : 1} defaultValue={c.body_ko ?? ""} /></label>}
          <label>{c.kind === "tip" ? "설명 (우즈벡어)" : "덧붙임 (우즈벡어, 비우면 기본 문구)"}<textarea className="input" name="body_uz" rows={c.kind === "tip" ? 6 : 2} defaultValue={c.body_uz ?? ""} /></label>
          {c.kind === "writing" && <label>모범답안 (다음 쓰기 날 답장으로 올라감)<textarea className="input" name="answer" rows={2} defaultValue={c.answer ?? ""} /></label>}
          </>}
          {c.meaning_ko && <p className="muted" style={{ margin: "4px 0 0" }}>한국어 뜻: {c.meaning_ko}</p>}
        </div>
      </div>
      <div className="row">
        <span className="grow" />
        <button className="btn" formAction={rejectItem}>버리기</button>
        <button className="btn" formAction={saveItem}>저장</button>
        <button className="btn" formAction={postNow}>지금 올리기</button>
      </div>
    </form>
  );
}

export default async function AutoAdmin({ searchParams }: { searchParams: Promise<{ m?: string; e?: string; r?: string }> }) {
  await requireOwner();
  const { m, e, r } = await searchParams;
  const sb = db();
  const auto = await autoApprove();
  const [st, { data: items, error }, { count: wait }, { count: botUsers }, { data: funs, error: funErr }] = await Promise.all([
    stock().catch(() => []),
    sb.from("daily_cards").select(CARD_COLS2).in("kind", ["writing", "tip", "question"]).in("status", auto ? ["draft", "approved"] : ["approved", "draft"]).order("sort").order("id"),
    sb.from("bot_users").select("tg_id", { count: "exact", head: true }).not("waitlist_at", "is", null),
    sb.from("bot_users").select("tg_id", { count: "exact", head: true }),
    sb.from("daily_cards").select(CARD_COLS3).eq("kind", "fun").in("status", ["draft", "approved"]).order("sort").order("id"),
  ]);
  const funList = (funs ?? []) as unknown as Card[];
  const list = (items ?? []) as unknown as Card[];
  const [past, listen, ig] = await Promise.all([pastOn(), listeningState().catch(() => []), igStatus().catch(() => "?")]);

  const low = [...st].sort((a, b) => a.days - b.days);
  const lowN = low.filter((x) => x.days < 14).length;
  const recN = listen.filter((x) => x.recorded).length;
  const On = ({ on }: { on: boolean }) => <span className={`badge${on ? " ok" : ""}`}>{on ? "켜짐" : "꺼짐"}</span>;

  return (
    <div className="wrap wide">
      {m && MSG[m] && <div className="notice ok">{MSG[m]}{r ? ` (${r})` : ""}</div>}
      {e && <div className="notice err">{e}</div>}
      {error && <div className="notice err">새 표가 아직 없어요 — Supabase SQL Editor에서 <b>0008_autopilot.sql</b>을 실행해 주세요.</div>}

      <div className="adm-hello">
        <h1>자동 운영</h1>
        <p>채널 글은 창고에서 편성표대로 자동으로 올라가요. {lowN ? `창고 ${lowN}종이 2주 치보다 적어요.` : "창고는 넉넉해요."}</p>
      </div>

      <ul className="set-list" aria-label="자동 운영 상태">
        <li>
          <div className="grow"><b>자동 승인</b> <On on={auto} />
            <p className="muted">{auto ? "창고 글이 승인 없이 순서대로 올라가요. 마음에 안 드는 글만 아래 '다음 글'에서 버리세요." : "아침 카드·이 화면에서 승인한 글만 올라가요."}</p></div>
          <form action={toggleAuto}><input type="hidden" name="on" value={auto ? "off" : "on"} /><button className="btn">{auto ? "끄기" : "켜기"}</button></form>
        </li>
        <li>
          <div className="grow"><b>기출 원문 올리기</b> <On on={past} />
            <p className="muted">국립국제교육원 허락 전이라 꺼 두었어요. 대신 새로 쓴 유형별 문제가 올라가요.</p></div>
          <form action={togglePast}><input type="hidden" name="on" value={past ? "off" : "on"} /><button className="btn">{past ? "끄기" : "켜기"}</button></form>
        </li>
        <li>
          <div className="grow"><b>매니저 봇</b> <span className={`badge${hasManager() ? " ok" : " check"}`}>{hasManager() ? "연결됨" : "토큰 없음"}</span>
            <p className="muted">소식 초안 승인 · 영상 → 인스타·채널 · 인스타: {ig}. {hasManager() ? "" : "Vercel에 MANAGER_BOT_TOKEN을 넣어 주세요."}</p></div>
          <a className="btn" href="/api/manager/setup">연결·점검</a>
        </li>
        <li>
          <div className="grow"><b>듣기 문제 녹음</b> <span className={`badge${recN === listen.length ? " ok" : " check"}`}>{recN} / {listen.length}</span>
            <p className="muted">봇에 /rec 를 보내면 대본이 와요. 음성 메시지로 읽어 보내면 화요일 14시에 순서대로 올라가요.</p></div>
        </li>
      </ul>

      <h2>창고 <span className="n">남은 날 수 · 적은 순</span></h2>
      <div className="tbl">
        <table className="grid">
          <thead><tr><th scope="col">종류</th><th scope="col">남은 개수</th><th scope="col">약</th></tr></thead>
          <tbody>{low.map((x) => (
            <tr key={x.kind}><td>{KIND_KO[x.kind]}</td><td>{x.left}</td><td>{x.days}일 치 {x.days < 14 ? <span className="badge bad">2주 미만</span> : null}</td></tr>
          ))}</tbody>
        </table>
      </div>
      <p className="muted st-note">2주 치 밑으로 떨어지면 월요일 아침에 봇으로 알려 드려요. 그때 Claude 대화에서 &quot;다음 묶음 만들어줘&quot;라고 하면 돼요.</p>

      <h2>지금 바로 올리기</h2>
      <div className="row now-btns">
        <form action={postNow}><input type="hidden" name="what" value="library" /><button className="btn">자료 소개</button></form>
        <form action={postNow}><input type="hidden" name="what" value="recruit" /><button className="btn">수업 모집</button></form>
        <form action={postNow}><input type="hidden" name="what" value="consult" /><button className="btn">유학 상담</button></form>
      </div>
      <p className="muted st-note">봇 사용자 {botUsers ?? 0}명 · 수업 대기 명단 {wait ?? 0}명</p>

      <h2>다음 글 <span className="n">위에서부터 순서대로 올라가요</span></h2>
      {funErr && !error && <div className="notice err">재미 콘텐츠는 <b>0009_fun.sql</b>을 실행해야 보여요.</div>}
      {[...SECTIONS.map((x) => ({ title: x.title, items: list.filter((c) => c.kind === x.kind && (!x.tags || x.tags.includes(c.tag ?? "tip"))) })), { title: "재미 콘텐츠 (매일 21시 + 일요일 14·20시)", items: funList }].map((x) => (
        <details key={x.title} className="fold next-fold">
          <summary>{x.title} <span className="n">{x.items.length}개</span></summary>
          {!x.items.length ? <p className="muted">창고가 비었어요.</p> : x.items.slice(0, 5).map((c) => <Item key={c.id} c={c} />)}
          {x.items.length > 5 ? <p className="muted">앞의 5개만 보여요.</p> : null}
        </details>
      ))}

      <details className="fold next-fold">
        <summary>한 주 편성표 (타슈켄트 시간 · 한국은 +4시간)</summary>
        <div className="tbl">
          <table className="grid">
            <thead><tr><th scope="col">요일</th>{HOURS.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
            <tbody>{WEEK.map((w) => <tr key={w[0]}>{w.map((x, i) => <td key={i}>{x}</td>)}</tr>)}</tbody>
          </table>
        </div>
        <p className="muted">(알림) = 알림 소리가 나는 시간(소식도 소리 남). 나머지는 조용히 올라가요.</p>
        <p className="muted">시험이 있는 날은 10시 응원 · 14시 &quot;TOPIK I 어땠어요?&quot; · 20시 &quot;TOPIK II 어땠어요?&quot;(투표)가 자동으로 더해지고, 성적 발표 7·3·1일 전에도 글이 올라가요.</p>
      </details>
    </div>
  );
}
