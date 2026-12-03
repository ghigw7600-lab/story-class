import JoinButton from "@/components/JoinButton";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireOwner } from "@/lib/session";
import { db } from "@/lib/db";
import { CLASS_COLS, ENROLL_COLS, type ClassRow, type Enrollment } from "@/lib/types";
import { zoned, DAY_KO, hhmm } from "@/lib/time";
import { STATUS_KO, STATUS_HINT, STEPS, NEXT, NEXT_LABEL, TRACK_KO, LEVEL_KO, warnings } from "@/lib/classes";
import AdminTop from "../../AdminTop";
import ClassForm from "../../ClassForm";
import { updateClass, confirmPayment, approveFree, dropEnrollment, moveEnrollment } from "../../actions";

const MSG: Record<string, [string, string]> = {
  created: ["반을 만들었어요 — 지금은 '준비'(학생에게 안 보임) 상태예요.", "ok"], saved: ["저장했어요.", "ok"],
  dropped: ["그만둠으로 바꿨어요 (기록은 남음).", "ok"], no_zoom: ["Zoom 링크가 아직 없어요. [반 정보]에서 넣어 주세요.", "err"],
  rejected: ["거절·안내를 보냈어요. 학생은 관심 학생 목록으로 돌아갔어요.", "ok"],
  rejected_nobot: ["거절로 바꿨지만 봇 안내는 못 보냈어요 (학생이 봇을 안 열었거나 막음) — 텔레그램으로 직접 알려 주세요.", "err"],
  approved: ["승인했어요 — 학생에게 봇으로 알렸어요.", "ok"], moved: ["다른 반으로 옮겼어요.", "ok"],
  dup: ["그 반에 이미 같은 학생이 있어요.", "err"], badstatus: ["지금 상태에서는 그렇게 바꿀 수 없어요.", "err"], noname: ["반 이름을 써 주세요.", "err"],
};
const STATE: Record<string, string> = { applied: "승인 대기", proof: "입금 사진 옴", active: "수강 중", dropped: "그만둠", rejected: "거절·안내함" };
type Person = { tg_id: number; passport_name: string | null; tg_name: string | null; tg_username: string | null; phone: string | null };
type Lead = { tg_id: number; topik_level: string | null };
type Att = { tg_id: number; lesson_date: string; state: "present" | "late" | "outside"; first_at: string };
type Ev = { at: string; kind: string; detail: string | null };

// 최근 4주 동안 이 반의 수업 날짜 (반 시간대 기준)
function lessonDates(c: ClassRow, weeks = 4) {
  const out: string[] = [];
  const todayStr = zoned(c.tz).date;
  for (let i = weeks * 7; i >= 0; i--) {
    const z = zoned(c.tz, new Date(Date.now() - i * 864e5));
    if (!c.days.includes(z.weekday)) continue;
    if (c.starts_on && z.date < c.starts_on) continue;
    if (c.ends_on && z.date > c.ends_on) continue;
    if (z.date <= todayStr && !out.includes(z.date)) out.push(z.date);
  }
  return out;
}

const TABS = [["roster", "명단"], ["att", "출석"], ["info", "반 정보"], ["log", "기록"]] as const;

export default async function ClassPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ m?: string; n?: string; tab?: string; f?: string }> }) {
  await requireOwner();
  const { id } = await params;
  const { m, n, tab = "roster", f = "" } = await searchParams;
  const sb = db();
  const { data: cRow } = await sb.from("classes").select(CLASS_COLS).eq("id", id).maybeSingle();
  if (!cRow) notFound();
  const c = cRow as ClassRow;
  const [{ data: en }, { data: att }, { data: staff }, { data: others }] = await Promise.all([
    sb.from("enrollments").select(ENROLL_COLS).eq("class_id", id).order("created_at"),
    sb.from("attendance").select("tg_id,lesson_date,state,first_at").eq("class_id", id),
    sb.from("people").select("tg_id,passport_name,tg_name").order("created_at", { ascending: false }).limit(300),
    sb.from("classes").select("id,name").neq("id", id).in("status", ["draft", "waitlist", "open", "running"]),
  ]);
  const enroll = (en ?? []) as Enrollment[];
  const { data: ev } = await sb.from("events").select("at,kind,detail").in("target", [id, ...enroll.map((e) => e.id)]).order("at", { ascending: false }).limit(60);
  const ids = enroll.map((e) => e.tg_id);
  const [{ data: ppl }, { data: lv }] = ids.length
    ? await Promise.all([sb.from("people").select("tg_id,passport_name,tg_name,tg_username,phone").in("tg_id", ids), sb.from("bot_users").select("tg_id,topik_level").in("tg_id", ids)])
    : [{ data: [] }, { data: [] }];
  const pmap = new Map(((ppl ?? []) as Person[]).map((p) => [p.tg_id, p]));
  const lmap = new Map(((lv ?? []) as Lead[]).map((p) => [p.tg_id, p.topik_level]));
  const name = (tg: number) => pmap.get(tg)?.passport_name ?? pmap.get(tg)?.tg_name ?? String(tg);
  const active = enroll.filter((e) => e.status === "active").sort((a, b) => name(a.tg_id).localeCompare(name(b.tg_id)));
  const pending = enroll.filter((e) => e.status === "applied" || e.status === "proof");
  const gone = enroll.filter((e) => e.status === "dropped" || e.status === "rejected");
  const today = zoned(c.tz).date;
  const warn = warnings(c, active.length + pending.length, today);
  const next = NEXT[c.status];
  const stepIdx = STEPS.indexOf(c.status);
  const free = c.kind === "free";

  const FILTERS = [["", `승인·입금 대기 ${pending.length}`], ["active", `수강 중 ${active.length}`], ["gone", `그만둠·거절 ${gone.length}`]] as const;
  const shown = f === "active" ? active : f === "gone" ? gone : pending;
  const href = (q: Record<string, string>) => `/admin/class/${id}?${new URLSearchParams(q)}`;

  return (
    <>
      <AdminTop />
      <div className="wrap wide">
        <p><Link href="/admin/classes">← 반 목록</Link></p>
        <h1 style={{ marginBottom: 4 }}>{c.name}</h1>
        <div className="row">
          {free ? <span className="chip free">무료</span> : <span className="chip">유료 {c.fee != null ? Number(c.fee).toLocaleString("ko-KR") : ""}</span>}
          <span className="chip">{TRACK_KO[c.track]}</span>
          <span className="chip">{LEVEL_KO(c.min_level)}</span>
          <span className="muted">{c.days.length ? `${c.days.map((d) => DAY_KO[d]).join("·")} ${hhmm(c.start_time)}` : "요일·시간 없음"}{c.starts_on ? ` · 개강 ${c.starts_on}` : ""}</span>
        </div>
        {m === "status" && n && <div className="notice ok">{n}</div>}
        {m && MSG[m] && <div className={`notice ${MSG[m][1]}`}>{MSG[m][0]}</div>}

        {/* 상태 바 + 다음 단계 버튼 하나 */}
        <div className="card" style={{ marginTop: 12 }}>
          {c.status === "cancelled" ? <div className="steps"><span className="on">폐강</span></div> : (
            <div className="steps">{STEPS.map((s, i) => <span key={s} className={i === stepIdx ? "on" : i < stepIdx ? "done" : ""}>{STATUS_KO[s]}</span>)}</div>
          )}
          <p className="muted" style={{ margin: "0 0 8px" }}>지금: <b>{STATUS_KO[c.status]}</b> — {STATUS_HINT[c.status]}</p>
          <p style={{ margin: "0 0 10px" }}>
            수강 {active.length}명 · 대기 {pending.length}명 · 최소 {c.min_students ?? "-"} · 정원 {c.capacity}
            {warn.map((w) => <span key={w}> <span className="chip warn">⚠ {w}</span></span>)}
          </p>
          <div className="row">
            {next[0] && <Link href={`/admin/class/${id}/status?to=${next[0]}`} className="btn primary">{NEXT_LABEL[next[0]]}</Link>}
            {next.slice(1).length > 0 && (
              <details className="fold" style={{ marginLeft: 4 }}>
                <summary>⋯ 더보기</summary>
                <div className="row">{next.slice(1).map((s) => <Link key={s} href={`/admin/class/${id}/status?to=${s}`} className="btn small">{NEXT_LABEL[s] ?? STATUS_KO[s]}</Link>)}</div>
              </details>
            )}
            <span className="grow" />
            {c.zoom_url && <JoinButton id={c.id} className="btn small" label="🎥 Zoom 열기" />}
          </div>
        </div>

        <nav className="subtabs">{TABS.map(([k, l]) => <Link key={k} href={href({ tab: k })} className={tab === k ? "on" : ""}>{l}</Link>)}</nav>

        {tab === "roster" && (
          <>
            <div className="row" style={{ marginBottom: 8 }}>
              {FILTERS.map(([k, l]) => <Link key={k} href={href({ tab: "roster", f: k })} className={`btn small${f === k ? " primary" : ""}`}>{l}</Link>)}
            </div>
            {f === "" && free && pending.length > 0 && <p className="muted">무료반: 승인 전에 텔레그램으로 한국어 두세 마디 짧게 대화해서 급수(2~3급 이상)를 확인해요.</p>}
            {!shown.length && <p className="muted">없어요.</p>}
            {shown.map((e) => {
              const p = pmap.get(e.tg_id);
              const lvl = lmap.get(e.tg_id);
              return (
                <div key={e.id} className="card">
                  <div className="row">
                    <b>{name(e.tg_id)}</b>
                    {p?.tg_username ? <a href={`https://t.me/${p.tg_username}`} target="_blank">@{p.tg_username} 💬</a> : <span className="muted">{e.tg_id}</span>}
                    {p?.phone && <span className="muted">{p.phone}</span>}
                    <span className="chip">{lvl ? (lvl === "0" ? "급수 없음" : `${lvl === "4" ? "4급+" : `${lvl}급`}`) : "급수 ?"}</span>
                    <span className="grow" />
                    <span className={`badge ${e.status === "active" ? "ok" : e.status === "proof" || e.status === "applied" ? "check" : ""}`}>{STATE[e.status]}</span>
                  </div>
                  {e.reason && <p className="muted" style={{ margin: "4px 0 0" }}>이유: {e.reason}</p>}
                  {(e.status === "applied" || e.status === "proof") && (
                    <div className="row" style={{ marginTop: 8 }}>
                      {free ? (
                        <form action={approveFree}><input type="hidden" name="enrollment_id" value={e.id} /><input type="hidden" name="back" value={`/admin/class/${id}?m=approved`} /><button className="btn primary">✔ 승인</button></form>
                      ) : (
                        <form action={confirmPayment} className="row">
                          <input type="hidden" name="enrollment_id" value={e.id} />
                          <input type="hidden" name="back" value={`/admin/class/${id}?m=saved`} />
                          <input className="input" name="paid_amount" inputMode="numeric" defaultValue={c.fee ?? ""} style={{ maxWidth: 140 }} />
                          <button className="btn primary" disabled={e.status !== "proof"}>입금 확인</button>
                        </form>
                      )}
                      <Link href={`/admin/class/${id}/reject?e=${e.id}`} className="btn">거절·안내</Link>
                    </div>
                  )}
                  {e.status === "active" && (
                    <details className="fold"><summary>⋯ 그만둠 · 다른 반으로</summary>
                      <div className="row">
                        <form action={dropEnrollment} className="row">
                          <input type="hidden" name="enrollment_id" value={e.id} />
                          <input className="input" name="reason" placeholder="이유 (예: 연속 2번 말없이 결석)" style={{ maxWidth: 260 }} />
                          <button className="btn small">그만둠</button>
                        </form>
                        {(others ?? []).length > 0 && (
                          <form action={moveEnrollment} className="row">
                            <input type="hidden" name="enrollment_id" value={e.id} />
                            <select className="input" name="to_class" style={{ maxWidth: 220 }}>{(others ?? []).map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select>
                            <button className="btn small">{free ? "다른 반으로" : "다른 반·다음 기수로"}</button>
                          </form>
                        )}
                      </div>
                    </details>
                  )}
                </div>
              );
            })}
          </>
        )}

        {tab === "att" && <Attendance c={c} active={active} att={(att ?? []) as Att[]} name={name} />}

        {tab === "info" && <ClassForm c={c} teachers={(staff ?? []) as { tg_id: number; passport_name: string | null; tg_name: string | null }[]} action={updateClass} submit="저장" />}

        {tab === "log" && (
          <div className="tablewrap"><table className="grid">
            <thead><tr><th>언제</th><th>무엇</th></tr></thead>
            <tbody>
              {((ev ?? []) as Ev[]).map((x, i) => <tr key={i}><td>{new Date(x.at).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })}</td><td style={{ whiteSpace: "normal" }}>{x.detail ?? x.kind}</td></tr>)}
              {!(ev ?? []).length && <tr><td colSpan={2} className="muted">아직 기록이 없어요.</td></tr>}
            </tbody>
          </table></div>
        )}
      </div>
    </>
  );
}

function Attendance({ c, active, att, name }: { c: ClassRow; active: Enrollment[]; att: Att[]; name: (tg: number) => string }) {
  const dates = lessonDates(c);
  const amap = new Map(att.map((a) => [`${a.tg_id}|${a.lesson_date}`, a]));
  const todayStr = zoned(c.tz).date;
  return (
    <>
      <p className="muted">최근 4주 · ✔ 출석 · △ 지각(시작 10분 뒤) · ✕ 안 들어옴 · ○ 수업 시간 밖 — [수업 들어가기]를 누른 기록 기준.</p>
      <div className="tablewrap">
        <table className="grid">
          <thead><tr><th>학생</th>{dates.map((d) => <th key={d}>{d.slice(5).replace("-", "/")}</th>)}<th>출석률</th></tr></thead>
          <tbody>
            {active.map((e) => {
              let ok = 0, past = 0;
              const cells = dates.map((d) => {
                const a = amap.get(`${e.tg_id}|${d}`);
                if (d < todayStr || a) past++;
                if (a && a.state !== "outside") ok++;
                const mark = a ? (a.state === "present" ? "✔" : a.state === "late" ? "△" : "○") : d < todayStr ? "✕" : "";
                return <td key={d} title={a ? new Date(a.first_at).toLocaleTimeString("ko-KR", { timeZone: c.tz, hour: "2-digit", minute: "2-digit" }) : ""} style={{ textAlign: "center", background: mark === "✕" ? "var(--bad)" : mark === "△" ? "var(--check)" : undefined }}>{mark}</td>;
              });
              return <tr key={e.id}><td>{name(e.tg_id)}</td>{cells}<td>{past ? `${Math.round((ok / past) * 100)}%` : "-"}</td></tr>;
            })}
            {!active.length && <tr><td colSpan={dates.length + 2} className="muted">수강 중인 학생이 없어요.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
