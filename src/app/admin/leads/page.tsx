import Link from "next/link";
import { requireOwner } from "@/lib/session";
import { db } from "@/lib/db";
import AdminTop from "../AdminTop";
import { saveLead, placeLead } from "./actions";

// 🙋 관심 학생 — 대기 명단 + 거절·폐강으로 돌아온 학생. 반이 열리면 여기서 골라 넣음.
// 단계: 새로 옴 → 연락함 → 반에 넣음 / 놓침(이유)  (우즈벡 학원 전산 Modme·EduCRM 방식)
const STAGE: Record<string, string> = { new: "새로 옴", contacted: "연락함", placed: "반에 넣음", lost: "놓침" };
const WANT: Record<string, string> = { culture: "문화·회화", topik: "TOPIK 준비", both: "둘 다" };
const LEVEL = (l: string | null) => (l == null ? "?" : l === "0" ? "없음" : l === "4" ? "4급+" : `${l}급`);
const SOURCE: Record<string, string> = { wait: "대기 버튼(공지·모집 글)", classes: "수업 버튼", channel: "채널 글", reg: "접수 도우미", class: "신청 화면" };
const MSG: Record<string, [string, string]> = {
  saved: ["저장했어요.", "ok"], placed: ["반에 넣고 학생에게 봇으로 알렸어요.", "ok"],
  already: ["이미 그 반에 신청·수강 중이에요.", "err"], noclass: ["반을 골라 주세요.", "err"],
};
type U = { tg_id: number; first_name: string | null; username: string | null; source: string | null; waitlist_at: string; topik_level: string | null; want: string | null; lead_stage: string; lead_note: string | null; lost_reason: string | null };

export default async function Leads({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireOwner();
  const sp = await searchParams;
  const { m, stage = "open", want = "", lv = "" } = sp;
  const q = JSON.stringify({ stage, want, lv });
  let query = db().from("bot_users").select("tg_id,first_name,username,source,waitlist_at,topik_level,want,lead_stage,lead_note,lost_reason").not("waitlist_at", "is", null).order("waitlist_at", { ascending: false }).limit(300);
  if (stage === "open") query = query.in("lead_stage", ["new", "contacted"]);
  else if (stage) query = query.eq("lead_stage", stage);
  if (want) query = query.eq("want", want);
  if (lv === "2up") query = query.in("topik_level", ["2", "3", "4"]);
  else if (lv === "low") query = query.in("topik_level", ["0", "1"]);
  else if (lv === "none") query = query.is("topik_level", null);
  const [{ data }, { data: classes }] = await Promise.all([
    query,
    db().from("classes").select("id,name,status").in("status", ["draft", "waitlist", "open", "running"]).order("created_at", { ascending: false }),
  ]);
  const list = (data ?? []) as U[];
  const link = (patch: Record<string, string>) => `/admin/leads?${new URLSearchParams({ stage, want, lv, ...patch })}`;
  const Chips = ({ k, opts }: { k: "stage" | "want" | "lv"; opts: [string, string][] }) => (
    <div className="row" style={{ marginBottom: 6 }}>
      {opts.map(([v, l]) => <Link key={v} href={link({ [k]: v })} className={`btn small${sp[k] === v || (!sp[k] && v === (k === "stage" ? "open" : "")) ? " primary" : ""}`}>{l}</Link>)}
    </div>
  );

  return (
    <>
      <AdminTop />
      <div className="wrap wide">
        <h1>🙋 관심 학생</h1>
        <p className="muted">채널 공지·모집 글의 [Navbatga yozilish]나 봇 [🎓 수업]으로 들어와 대기 명단에 오른 학생이에요. 봇이 급수와 원하는 수업을 버튼으로 물어봐요. 거절·폐강된 학생도 여기로 돌아와요.</p>
        {m && MSG[m] && <div className={`notice ${MSG[m][1]}`}>{MSG[m][0]}</div>}
        <Chips k="stage" opts={[["open", "할 일 (새로 옴·연락함)"], ["placed", "반에 넣음"], ["lost", "놓침"], ["", "전체"]]} />
        <Chips k="want" opts={[["", "원하는 수업 전체"], ["culture", "문화·회화"], ["topik", "TOPIK 준비"], ["both", "둘 다"]]} />
        <Chips k="lv" opts={[["", "급수 전체"], ["2up", "2급 이상"], ["low", "없음·1급"], ["none", "모름"]]} />
        <p className="muted">{list.length}명</p>
        {!list.length && <div className="card muted">조건에 맞는 학생이 없어요.</div>}
        {list.map((u) => (
          <div key={u.tg_id} className="card">
            <div className="row">
              <b>{u.first_name ?? u.tg_id}</b>
              {u.username ? <a href={`https://t.me/${u.username}`} target="_blank">@{u.username} 💬</a> : <span className="muted">아이디 없음 · {u.tg_id}</span>}
              <span className="chip">{LEVEL(u.topik_level)}</span>
              <span className="chip">{u.want ? WANT[u.want] : "원하는 수업 ?"}</span>
              <span className="grow" />
              <span className="muted">{SOURCE[u.source ?? ""] ?? u.source ?? "직접"} · {u.waitlist_at.slice(5, 10).replace("-", "/")}</span>
              <span className="badge">{STAGE[u.lead_stage]}</span>
            </div>
            <div className="row" style={{ marginTop: 8, alignItems: "flex-start" }}>
              <form action={saveLead} className="row grow">
                <input type="hidden" name="tg_id" value={u.tg_id} /><input type="hidden" name="q" value={q} />
                <select className="input" name="stage" defaultValue={u.lead_stage} style={{ maxWidth: 130 }}>{Object.entries(STAGE).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
                <input className="input" name="note" defaultValue={u.lead_note ?? ""} placeholder="메모 (예: 한국어 대화 OK)" style={{ maxWidth: 240 }} />
                <select className="input" name="lost_reason" defaultValue={u.lost_reason ?? ""} style={{ maxWidth: 160 }}>
                  <option value="">놓친 이유</option><option>연락 안 됨</option><option>급수 안 맞음</option><option>시간 안 맞음</option><option>TOPIK만 원함</option><option>다른 곳</option>
                </select>
                <button className="btn small">저장</button>
              </form>
              {(classes ?? []).length > 0 && (
                <form action={placeLead} className="row">
                  <input type="hidden" name="tg_id" value={u.tg_id} /><input type="hidden" name="q" value={q} />
                  <select className="input" name="class_id" style={{ maxWidth: 200 }}>{(classes ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
                  <button className="btn small primary">반에 넣기</button>
                </form>
              )}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
