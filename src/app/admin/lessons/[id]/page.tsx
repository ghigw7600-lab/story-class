import Link from "next/link";
import { notFound } from "next/navigation";
import { requireOwner } from "@/lib/session";
import { db } from "@/lib/db";
import { getDaily, KIND_KO } from "@/lib/daily";
import { dayKo, type Prog } from "@/lib/report";

// 수업 › 매일 수업 › 문항 분석 (2026-12-17) — 문제마다 몇 %가 맞혔나, 어느 보기를 많이 골랐나, 누가 틀렸나
export const dynamic = "force-dynamic";

export default async function LessonStats({ params }: { params: Promise<{ id: string }> }) {
  await requireOwner();
  const id = Number((await params).id);
  const d = Number.isFinite(id) ? await getDaily(id) : null;
  if (!d) notFound();
  const sb = db();
  const { data } = await sb.from("lesson_progress").select("tg_id,lesson_id,watched_sec,finished,score,answers,updated_at").eq("lesson_id", id);
  const all = (data ?? []) as Prog[];
  const solvers = all.filter((p) => p.answers && p.score != null);
  const ids = [...new Set(all.map((p) => p.tg_id))];
  const { data: ppl } = ids.length ? await sb.from("people").select("tg_id,passport_name,tg_name").in("tg_id", ids) : { data: [] };
  const pname = new Map(((ppl ?? []) as { tg_id: number; passport_name: string | null; tg_name: string | null }[]).map((p) => [p.tg_id, p.passport_name || p.tg_name || String(p.tg_id)]));
  const n = solvers.length;
  const avg = n ? Math.round((solvers.reduce((s, p) => s + (p.score ?? 0), 0) / n / Math.max(1, d.questions.length)) * 100) : null;

  const rows = d.questions.map((q, i) => {
    const picks = [0, 0, 0, 0];
    const wrongBy: number[] = [];
    for (const p of solvers) { const k = p.answers![i]; if (k >= 0 && k < 4) picks[k]++; if (k !== q.answer) wrongBy.push(p.tg_id); }
    return { q, i, picks, rate: n ? Math.round(((n - wrongBy.length) / n) * 100) : null, wrongBy };
  });
  const hardest = [...rows].filter((r) => r.rate != null).sort((a, b) => a.rate! - b.rate!).slice(0, 3).filter((r) => r.rate! < 60);

  return (
    <div className="wrap wide">
      <p className="muted"><Link href="/admin/lessons">← 매일 수업</Link></p>
      <h1>문항 분석</h1>
      <p className="muted">{dayKo(d.publish_date)} · {KIND_KO[d.kind] ?? d.kind} · {d.title_ko}</p>

      <div className="kpis three">
        <div className="kpi"><span className="k">문제 푼 학생</span><span className="v">{n}<small>명</small></span></div>
        <div className="kpi"><span className="k">강의 끝까지 본 학생</span><span className="v">{all.filter((p) => p.finished).length}<small>명</small></span></div>
        <div className="kpi"><span className="k">평균 맞힘</span><span className="v">{avg ?? "—"}{avg != null ? <small>%</small> : null}</span></div>
      </div>

      {!n ? <div className="card empty-q"><b>아직 문제를 푼 학생이 없어요.</b><p className="muted">학생이 풀면 문제마다 맞힌 비율이 여기에 쌓여요.</p></div> : (
        <>
          {hardest.length ? <div className="notice">많이 틀린 문제: {hardest.map((r) => `${r.i + 1}번(${r.rate}%)`).join(" · ")} — 다음 수업이나 반 그룹방에서 한 번 더 짚어 주세요.</div> : null}
          {rows.map((r) => (
            <article key={r.i} className="card">
              <div className="row">
                <b>{r.i + 1}번</b>
                <span className={`badge ${r.rate! < 50 ? "bad" : r.rate! < 75 ? "check" : "ok"}`}>맞힘 {r.rate}%</span>
              </div>
              {r.q.guide ? <p className="muted" style={{ marginTop: 8 }}>{r.q.guide}</p> : null}
              <p style={{ whiteSpace: "pre-wrap", marginTop: 8 }}>{r.q.q.replace(/\[([^\]]+)\]/g, "$1")}</p>
              <ul className="bars">
                {r.q.choices.map((c, k) => {
                  const w = Math.round((r.picks[k] / n) * 100);
                  return (
                    <li key={k} className={k === r.q.answer ? "ans" : ""}>
                      <span className="bars-t">{k + 1}) {c}{k === r.q.answer ? " ✓" : ""}</span>
                      <span className="bars-b" aria-hidden="true"><i style={{ width: `${w}%` }} /></span>
                      <span className="bars-n">{r.picks[k]}명 · {w}%</span>
                    </li>
                  );
                })}
              </ul>
              {r.wrongBy.length ? <p className="muted">틀린 학생: {r.wrongBy.map((t, k) => <span key={t}>{k ? ", " : ""}<Link href={`/admin/students/${t}`}>{pname.get(t) ?? t}</Link></span>)}</p> : null}
            </article>
          ))}
        </>
      )}
    </div>
  );
}
