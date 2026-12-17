import Link from "next/link";
import { notFound } from "next/navigation";
import { requireOwner } from "@/lib/session";
import { db } from "@/lib/db";
import { KIND_KO } from "@/lib/daily";
import { postedLessons, progressOf, solved, pct, mondayOf, md, dayKo, addDays, type LessonLite, type Prog } from "@/lib/report";

// 학생 › 수강생 › 한 학생 (2026-12-17) — 결제 · 주차별 성적표 · 수업마다 맞힌/틀린 문제
export const dynamic = "force-dynamic";

type En = { id: string; status: string; paid_amount: number | null; paid_note: string | null; confirmed_at: string | null; created_at: string; reason: string | null; class_id: string; classes: { name: string; fee: number | null } | null };
const ST: Record<string, [string, string]> = { applied: ["신청만", "check"], proof: ["입금 사진 옴", "check"], active: ["수강 중", "ok"], dropped: ["그만둠", "bad"], rejected: ["거절", "bad"] };
const won = (n: number | null) => (n == null ? "—" : `${n.toLocaleString()}원`);

export default async function Student({ params }: { params: Promise<{ tg: string }> }) {
  await requireOwner();
  const tg = Number((await params).tg);
  if (!Number.isFinite(tg)) notFound();
  const sb = db();
  const [{ data: p }, { data: en }, { data: bu }] = await Promise.all([
    sb.from("people").select("tg_id,passport_name,tg_name,tg_username,phone,note,created_at,last_seen_at").eq("tg_id", tg).maybeSingle(),
    sb.from("enrollments").select("id,status,paid_amount,paid_note,confirmed_at,created_at,reason,class_id,classes(name,fee)").eq("tg_id", tg).order("created_at", { ascending: false }),
    sb.from("bot_users").select("topik_level").eq("tg_id", tg).maybeSingle(),
  ]);
  if (!p) notFound();
  const enrolls = (en ?? []) as unknown as En[];
  const since = enrolls.map((e) => e.confirmed_at?.slice(0, 10)).filter(Boolean).sort()[0] as string | undefined;
  const lessons = since ? await postedLessons(since) : [];
  const prog = await progressOf([tg]);
  const pm = new Map(prog.map((x) => [x.lesson_id, x]));
  const name = p.passport_name || p.tg_name || String(tg);
  const level = (bu as { topik_level: string | null } | null)?.topik_level;

  // 주차별 성적표 (월요일 기준)
  const weeks = new Map<string, LessonLite[]>();
  for (const l of lessons) { const w = mondayOf(l.publish_date); weeks.set(w, [...(weeks.get(w) ?? []), l]); }
  const weekRows = [...weeks.entries()].reverse().map(([w, ls]) => {
    const done = ls.filter((l) => solved(pm.get(l.id)));
    const daily = done.filter((l) => l.kind !== "test");
    const test = ls.find((l) => l.kind === "test");
    const tp = test ? pm.get(test.id) : undefined;
    return {
      w, n: ls.length, done: done.length, watched: ls.filter((l) => pm.get(l.id)?.finished).length,
      avg: daily.length ? Math.round(daily.reduce((s, l) => s + pct(pm.get(l.id)!, l), 0) / daily.length) : null,
      test: test ? (solved(tp) ? `${tp!.score}/${test.questions.length}` : "안 봄") : "—",
    };
  });
  const allDone = lessons.filter((l) => solved(pm.get(l.id)));
  const avgAll = allDone.length ? Math.round(allDone.reduce((s, l) => s + pct(pm.get(l.id)!, l), 0) / allDone.length) : null;
  const lastAt = prog.map((x) => x.updated_at).sort().pop();

  return (
    <div className="wrap wide">
      <p className="muted"><Link href="/admin/students?tab=active">← 수강생</Link></p>
      <h1>{name}</h1>
      <p className="muted">
        {p.tg_username ? <><a href={`https://t.me/${p.tg_username}`} target="_blank" rel="noopener">@{p.tg_username}</a> · </> : null}
        {p.phone ? `${p.phone} · ` : ""}수준 테스트 {level == null ? "안 봄" : level === "0" ? "급수 없음" : `${level}급`} · 가입 {md(p.created_at)}
      </p>

      <div className="kpis three">
        <div className="kpi"><span className="k">푼 수업</span><span className="v">{allDone.length}<small>/{lessons.length}</small></span></div>
        <div className="kpi"><span className="k">평균 맞힘</span><span className="v">{avgAll ?? "—"}{avgAll != null ? <small>%</small> : null}</span></div>
        <div className="kpi"><span className="k">마지막 학습</span><span className="v">{lastAt ? md(lastAt.slice(0, 10)) : "없음"}</span></div>
      </div>

      <h2>결제</h2>
      {enrolls.length ? (
        <div className="tbl"><table className="grid">
          <thead><tr><th scope="col">반</th><th scope="col">상태</th><th scope="col">받은 금액</th><th scope="col">확인한 날</th><th scope="col">메모</th></tr></thead>
          <tbody>{enrolls.map((e) => (
            <tr key={e.id}>
              <td><Link href={`/admin/class/${e.class_id}`}>{e.classes?.name ?? "—"}</Link></td>
              <td><span className={`badge ${ST[e.status]?.[1] ?? ""}`}>{ST[e.status]?.[0] ?? e.status}</span></td>
              <td>{won(e.paid_amount)}</td><td>{md(e.confirmed_at?.slice(0, 10))}</td><td>{e.paid_note ?? e.reason ?? "—"}</td>
            </tr>
          ))}</tbody>
        </table></div>
      ) : <p className="muted">신청한 반이 없어요.</p>}

      <h2>주차별 성적표</h2>
      {weekRows.length ? (
        <div className="tbl"><table className="grid">
          <thead><tr><th scope="col">주</th><th scope="col">문제 푼 날</th><th scope="col">강의 끝까지</th><th scope="col">평일 평균 맞힘</th><th scope="col">토요 주간평가</th></tr></thead>
          <tbody>{weekRows.map((r) => (
            <tr key={r.w}>
              <td>{md(r.w)}~{md(addDays(r.w, 5))}</td>
              <td>{r.done}/{r.n}{r.done < r.n ? <span className="badge check" style={{ marginLeft: 8 }}>{r.n - r.done}일 빠짐</span> : null}</td>
              <td>{r.watched}/{r.n}</td><td>{r.avg == null ? "—" : `${r.avg}%`}</td><td>{r.test}</td>
            </tr>
          ))}</tbody>
        </table></div>
      ) : <p className="muted">{since ? "아직 올라간 수업이 없어요." : "입금 확인 뒤부터 기록이 쌓여요."}</p>}

      <h2>수업마다 맞힌 문제</h2>
      <p className="muted">○ 맞힘 · ✕ 틀림 · – 안 품. 줄을 누르면 틀린 문제와 고른 답이 보여요.</p>
      {lessons.length ? [...lessons].reverse().map((l) => <LessonRow key={l.id} l={l} p={pm.get(l.id)} />) : null}
    </div>
  );
}

function LessonRow({ l, p }: { l: LessonLite; p?: Prog }) {
  const a = p?.answers ?? null;
  const wrong = a ? l.questions.map((q, i) => ({ q, i, pick: a[i] })).filter((x) => x.pick !== x.q.answer) : [];
  return (
    <details className="card qrow">
      <summary>
        <span className="qrow-d">{dayKo(l.publish_date)}</span>
        <span className="badge">{KIND_KO[l.kind] ?? l.kind}</span>
        <span className="qrow-t">{l.title_ko}</span>
        <span className="qrow-s">{solved(p) ? `${p!.score}/${l.questions.length}` : p?.watched_sec ? "강의만" : "안 함"}</span>
        <span className="ox" aria-label={a ? `맞힘 ${p!.score}개` : "안 품"}>
          {l.questions.map((q, i) => <i key={i} className={!a ? "" : a[i] === q.answer ? "o" : "x"}>{!a ? "–" : a[i] === q.answer ? "○" : "✕"}</i>)}
        </span>
      </summary>
      {!a ? <p className="muted">아직 문제를 풀지 않았어요.</p> : !wrong.length ? <p className="muted">모두 맞혔어요.</p> : (
        <ol className="wrong">
          {wrong.map(({ q, i, pick }) => (
            <li key={i}>
              <p><b>{i + 1}번</b> {q.q.replace(/\[([^\]]+)\]/g, "$1")}</p>
              <p className="muted">고른 답: {pick != null && pick >= 0 ? `${pick + 1}) ${q.choices[pick]}` : "안 고름"} · 정답: {q.answer + 1}) {q.choices[q.answer]}</p>
            </li>
          ))}
        </ol>
      )}
      <p><Link href={`/admin/lessons/${l.id}`}>이 수업 문항 분석 보기</Link></p>
    </details>
  );
}
