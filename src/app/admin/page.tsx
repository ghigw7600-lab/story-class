import Link from "next/link";
import { requireOwner } from "@/lib/session";
import { db } from "@/lib/db";
import { CLASS_COLS, type ClassRow } from "@/lib/types";
import { zoned } from "@/lib/time";
import { warnings, classCounts } from "@/lib/classes";
import { kstToday, KIND_KO } from "@/lib/daily";
import { dropRisks } from "@/lib/report";

// 오늘 (2026-12-11 개편) — 처리할 일 한 줄 목록(큐). 줄을 누르면 그 일을 하는 화면으로.
// 입금 확인은 '학생 › 수강생 › 입금 확인'에서, 수업 검수는 '수업'에서, 관심 학생은 '학생 › 관심 학생'에서.
export const dynamic = "force-dynamic";

const MSG: Record<string, string> = { confirmed: "입금 확인 — 학생에게 봇으로 알렸어요.", approved: "승인 — 학생에게 봇으로 알렸어요." };
const WD = ["일", "월", "화", "수", "목", "금", "토"];
const dayKo = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))} (${WD[new Date(`${d}T00:00:00Z`).getUTCDay()]})`;
const TODAY_ST: Record<string, string> = { draft: "아직 검수 전 — 19:00 전에 승인해야 올라가요", approved: "승인됨 · 19:00에 자동으로 올라가요", posted: "올렸어요", skipped: "건너뛰는 날" };

type Pending = { id: string; tg_id: number; status: string; class_id: string };
type Task = { href: string; kind: string; text: string; meta: string };

export default async function Today({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  await requireOwner();
  const { m } = await searchParams;
  const sb = db();
  const today = kstToday();
  const week = new Date(Date.parse(today + "T00:00:00Z") + 9 * 86400_000).toISOString().slice(0, 10);
  // 다음 주 월~토 (수업은 전 주 금요일에 만들어 검수 — CLAUDE.md)
  const dow = new Date(today + "T00:00:00Z").getUTCDay() || 7;
  const nMon = new Date(Date.parse(today + "T00:00:00Z") + (8 - dow) * 86400_000).toISOString().slice(0, 10);
  const nSat = new Date(Date.parse(nMon + "T00:00:00Z") + 5 * 86400_000).toISOString().slice(0, 10);
  const [{ data: classes }, { data: pend }, count, { data: leads, count: leadN }, { data: dl }] = await Promise.all([
    sb.from("classes").select(CLASS_COLS).not("status", "in", "(closed,cancelled)"),
    sb.from("enrollments").select("id,tg_id,status,class_id").in("status", ["applied", "proof"]).order("created_at"),
    classCounts(),
    sb.from("bot_users").select("tg_id,first_name,topik_level", { count: "exact" }).not("waitlist_at", "is", null).eq("lead_stage", "new").order("waitlist_at", { ascending: false }).limit(3),
    sb.from("daily_lessons").select("id,publish_date,status,title_ko,kind").gte("publish_date", today).lte("publish_date", week).order("publish_date"),
  ]);

  const cls = (classes ?? []) as ClassRow[];
  const cmap = new Map(cls.map((c) => [c.id, c]));
  const pending = ((pend ?? []) as Pending[]).filter((p) => cmap.has(p.class_id));
  const ids = [...new Set(pending.map((p) => p.tg_id))];
  const { data: ppl } = ids.length ? await sb.from("people").select("tg_id,passport_name,tg_name").in("tg_id", ids) : { data: [] };
  const pname = new Map(((ppl ?? []) as { tg_id: number; passport_name: string | null; tg_name: string | null }[]).map((p) => [p.tg_id, p.passport_name || p.tg_name || String(p.tg_id)]));
  const days = (dl ?? []) as { id: number; publish_date: string; status: string; title_ko: string; kind: string }[];
  const drafts = days.filter((d) => d.status === "draft" && d.publish_date <= new Date(Date.parse(today + "T00:00:00Z") + 7 * 86400_000).toISOString().slice(0, 10));
  const todayD = days.find((d) => d.publish_date === today);
  const tk = zoned("Asia/Tashkent").date;
  const fix = cls.map((c) => { const n = count(c.id); return { c, w: warnings(c, n.active + n.pending, tk) }; }).filter((x) => x.w.length && x.c.status !== "draft");

  // 처리할 일: 급한 순 — 오늘 수업 검수 → 입금 확인 → 다른 날 수업 검수 → 반 → 관심 학생
  const tasks: Task[] = [];
  if (todayD?.status === "draft") tasks.push({ href: "/admin/lessons", kind: "수업 검수", text: `오늘 ${dayKo(today)} ${todayD.title_ko}`, meta: "19:00 전에 승인" });
  const nextN = days.filter((d) => d.publish_date >= nMon && d.publish_date <= nSat).length;
  if (dow >= 4 && nextN < 6) tasks.push({ href: "/admin/lessons", kind: "수업 만들기", text: `다음 주 ${dayKo(nMon)}~${dayKo(nSat)} 수업 ${nextN}/6개`, meta: dow === 5 ? "오늘(금) 만들 차례" : dow === 4 ? "내일(금) 만들 차례" : dow === 6 ? "늦어도 내일까지" : "내일 첫 수업 — 오늘 꼭" });
  for (const p of pending) {
    const c = cmap.get(p.class_id)!;
    const free = c.kind === "free";
    tasks.push({ href: `/admin/students?tab=pay#e-${p.id}`, kind: free ? "승인" : "입금 확인", text: `${pname.get(p.tg_id) ?? p.tg_id} · ${c.name}`, meta: free ? "무료반 승인 대기" : p.status === "proof" ? "입금 사진 옴" : "신청만 · 사진 아직" });
  }
  for (const d of drafts.filter((x) => x !== todayD)) tasks.push({ href: "/admin/lessons", kind: "수업 검수", text: `${dayKo(d.publish_date)} ${d.title_ko}`, meta: KIND_KO[d.kind] ?? d.kind });
  for (const { c, w } of fix) tasks.push({ href: `/admin/class/${c.id}`, kind: "반 손보기", text: c.name, meta: w.join(" · ") });
  // 이탈 주의 (12-17): 수강 중인데 최근 수업을 안 하는 학생 → 반 그룹방·개인 메시지로 한 번 챙기기
  const { data: act } = await sb.from("enrollments").select("tg_id,confirmed_at,created_at").eq("status", "active");
  const risks = await dropRisks(((act ?? []) as { tg_id: number; confirmed_at: string | null; created_at: string }[]).map((a) => ({ tg_id: a.tg_id, since: (a.confirmed_at ?? a.created_at).slice(0, 10) })));
  if (risks.length) {
    const { data: rp } = await sb.from("people").select("tg_id,passport_name,tg_name").in("tg_id", risks.map((r) => r.tg_id));
    const rn = new Map(((rp ?? []) as { tg_id: number; passport_name: string | null; tg_name: string | null }[]).map((p) => [p.tg_id, p.passport_name || p.tg_name || String(p.tg_id)]));
    for (const r of risks) tasks.push({ href: `/admin/students/${r.tg_id}`, kind: "이탈 주의", text: rn.get(r.tg_id) ?? String(r.tg_id), meta: `${r.missed ? `최근 수업 ${r.missed}일 안 함` : ""}${r.missed && r.days != null ? " · " : ""}${r.days != null ? `마지막 학습 ${r.days}일 전` : r.missed ? "" : "아직 한 번도 안 함"}` });
  }
  for (const l of (leads ?? []) as { tg_id: number; first_name: string | null; topik_level: string | null }[]) {
    tasks.push({ href: "/admin/leads", kind: "관심 학생", text: l.first_name ?? String(l.tg_id), meta: l.topik_level == null ? "수준 모름" : l.topik_level === "0" ? "급수 없음" : `${l.topik_level}급` });
  }

  const nPay = pending.length;
  const nLesson = drafts.length;
  return (
    <div className="wrap wide">
      {m && MSG[m] && <div className="notice ok">{MSG[m]}</div>}
      <div className="adm-hello">
        <h1>오늘 · {dayKo(today)}</h1>
        <p>오늘 수업: {todayD ? `${todayD.title_ko} — ${TODAY_ST[todayD.status] ?? todayD.status}` : "없음"}</p>
      </div>

      <div className="kpis three">
        <Link href="/admin/students?tab=pay" className="kpi"><span className="k">입금·승인 확인</span><span className={`v${nPay ? " warn" : ""}`}>{nPay}<small>명</small></span></Link>
        <Link href="/admin/lessons" className="kpi"><span className="k">검수할 수업 (7일 안)</span><span className={`v${nLesson ? " warn" : ""}`}>{nLesson}<small>개</small></span></Link>
        <Link href="/admin/leads" className="kpi"><span className="k">새 관심 학생</span><span className="v">{leadN ?? 0}<small>명</small></span></Link>
      </div>

      <section aria-labelledby="qH">
        <div className="q-head">
          <h2 id="qH">처리할 일 <span className="n">{tasks.length}</span></h2>
          {tasks.length ? <Link href={tasks[0].href} className="btn primary">첫 일부터 처리</Link> : null}
        </div>
        {tasks.length ? (
          <ol className="queue">
            {tasks.map((t, i) => (
              <li key={i}>
                <Link href={t.href}>
                  <span className="q-k">{t.kind}</span>
                  <span className="q-t">{t.text}</span>
                  <span className="q-m">{t.meta}</span>
                </Link>
              </li>
            ))}
          </ol>
        ) : (
          <div className="card empty-q"><b>지금 처리할 일이 없어요.</b><p className="muted">새 입금·검수할 수업이 생기면 여기에 줄로 나타나요.</p></div>
        )}
        {(leadN ?? 0) > 3 ? <p className="muted q-more"><Link href="/admin/leads">관심 학생 {leadN}명 모두 보기</Link></p> : null}
      </section>
    </div>
  );
}
