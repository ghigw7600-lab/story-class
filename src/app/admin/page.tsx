import Link from "next/link";
import { requireOwner } from "@/lib/session";
import { db } from "@/lib/db";
import { CLASS_COLS, type ClassRow } from "@/lib/types";
import { zoned } from "@/lib/time";
import { warnings, classCounts, STATUS_KO } from "@/lib/classes";
import AdminTop from "./AdminTop";
import { confirmPayment, approveFree } from "./actions";
import { kstToday } from "@/lib/daily";

// 관리 홈 = 오늘 할 일만 (반 표·반 만들기는 '📚 반' 탭으로 옮김, 2026-12-03)
const MSG: Record<string, string> = { confirmed: "입금 확인 — 학생에게 봇으로 알렸어요.", approved: "승인 — 학생에게 봇으로 알렸어요." };
type Pending = { id: string; tg_id: number; status: string; proof_path: string | null; proof_at: string | null; created_at: string; class_id: string };
type Person = { tg_id: number; passport_name: string | null; tg_name: string | null; tg_username: string | null; phone: string | null };

export default async function Admin({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  await requireOwner();
  const { m } = await searchParams;
  const sb = db();
  const [{ data: classes }, { data: pend }, count, { count: newLeads }] = await Promise.all([
    sb.from("classes").select(CLASS_COLS).not("status", "in", "(closed,cancelled)"),
    sb.from("enrollments").select("id,tg_id,status,proof_path,proof_at,created_at,class_id").in("status", ["applied", "proof"]).order("created_at", { ascending: false }),
    classCounts(),
    sb.from("bot_users").select("tg_id", { count: "exact", head: true }).not("waitlist_at", "is", null).eq("lead_stage", "new"),
  ]);
  // 매일 수업: 오늘~7일 뒤 중 아직 승인 안 된 것 · 오늘 것 상태 (19:00 KST 자동 업로드)
  const today = kstToday();
  const week = new Date(Date.parse(today + "T00:00:00Z") + 7 * 86400_000).toISOString().slice(0, 10);
  const { data: dl } = await sb.from("daily_lessons").select("publish_date,status,title_ko").gte("publish_date", today).lte("publish_date", week).order("publish_date");
  const days = (dl ?? []) as { publish_date: string; status: string; title_ko: string }[];
  const drafts = days.filter((d) => d.status === "draft");
  const todayD = days.find((d) => d.publish_date === today);
  const TODAY_ST: Record<string, string> = { draft: "승인 전", approved: "승인됨 · 19시에 올라가요", posted: "올렸어요", skipped: "건너뜀" };
  const cls = (classes ?? []) as ClassRow[];
  const cmap = new Map(cls.map((c) => [c.id, c]));
  const pending = ((pend ?? []) as Pending[]).filter((p) => cmap.has(p.class_id));
  const ids = [...new Set(pending.map((p) => p.tg_id))];
  const { data: ppl } = ids.length ? await sb.from("people").select("tg_id,passport_name,tg_name,tg_username,phone").in("tg_id", ids) : { data: [] };
  const pmap = new Map(((ppl ?? []) as Person[]).map((p) => [p.tg_id, p]));
  const links = new Map<string, string>();
  await Promise.all(pending.filter((p) => p.proof_path).map(async (p) => {
    const { data } = await sb.storage.from("proofs").createSignedUrl(p.proof_path!, 600);
    if (data?.signedUrl) links.set(p.id, data.signedUrl);
  }));
  const todayTk = zoned("Asia/Tashkent").date;
  const fix = cls.map((c) => { const n = count(c.id); return { c, w: warnings(c, n.active + n.pending, todayTk) }; }).filter((x) => x.w.length && x.c.status !== "draft");

  return (
    <>
      <AdminTop />
      <div className="wrap wide">
        {m && MSG[m] && <div className="notice ok">{MSG[m]}</div>}
        <div className="adm-hello">
          <h1>오늘 할 일</h1>
          <p>{today} · 처리할 것만 모았어요. 칸을 누르면 그 화면으로 가요.</p>
        </div>
        <div className="kpis">
          <a href="#pay" className={`kpi${pending.length ? " warn" : ""}`}><span className="k">입금·승인 확인 대기</span><span className="v">{pending.length}<small>명</small></span><span className="s">{pending.length ? "아래에서 바로 확인" : "없어요"}</span></a>
          <Link href="/admin/lessons" className={`kpi${drafts.length || !todayD || todayD.status === "draft" ? " warn" : ""}`}><span className="k">승인할 매일 수업 (7일 안)</span><span className="v">{drafts.length}<small>개</small></span><span className="s">오늘: {todayD ? TODAY_ST[todayD.status] : "수업 없음"}</span></Link>
          <Link href="/admin/leads" className="kpi"><span className="k">새 관심 학생</span><span className="v">{newLeads ?? 0}<small>명</small></span><span className="s">수준 테스트 · 대기 명단</span></Link>
          <Link href="/admin/classes" className={`kpi${fix.length ? " warn" : ""}`}><span className="k">손볼 반</span><span className="v">{fix.length}<small>개</small></span><span className="s">{cls.filter((c) => c.status === "open").length}개 반 신청 받는 중</span></Link>
        </div>

        <h2 id="pay">입금·승인 확인 대기</h2>
        {!pending.length && <p className="muted">없어요.</p>}
        {pending.map((p) => {
          const who = pmap.get(p.tg_id);
          const c = cmap.get(p.class_id)!;
          const free = c.kind === "free";
          return (
            <div key={p.id} className="card">
              <div className="row">
                <b>{who?.passport_name ?? who?.tg_name ?? p.tg_id}</b>
                {who?.tg_username && <a href={`https://t.me/${who.tg_username}`} target="_blank">@{who.tg_username} 💬</a>}
                {who?.phone && <span className="muted">{who.phone}</span>}
                <span className="grow" />
                <Link href={`/admin/class/${c.id}`}>{c.name}</Link>
                {free && <span className="chip free">무료</span>}
                <span className="badge check">{free ? "승인 대기" : p.status === "proof" ? "입금 사진 옴" : "신청만"}</span>
              </div>
              {links.get(p.id) && (
                <p><a href={links.get(p.id)} target="_blank"><img src={links.get(p.id)} alt="입금 사진" style={{ maxWidth: 240, maxHeight: 240, border: "1px solid var(--line)", borderRadius: 8 }} /></a></p>
              )}
              <div className="row" style={{ marginTop: 8 }}>
                {free ? (
                  <form action={approveFree}><input type="hidden" name="enrollment_id" value={p.id} /><button className="btn primary">✔ 승인</button></form>
                ) : (
                  <form action={confirmPayment} className="row">
                    <input type="hidden" name="enrollment_id" value={p.id} />
                    <input className="input" name="paid_amount" inputMode="numeric" placeholder={`받은 금액 (수강료 ${c.fee ?? "-"})`} defaultValue={c.fee ?? ""} style={{ maxWidth: 180 }} />
                    <input className="input" name="paid_note" placeholder="예: 국내 이체 · 해외송금" style={{ maxWidth: 240 }} />
                    <button className="btn primary" disabled={p.status !== "proof"}>✔ 입금 확인</button>
                  </form>
                )}
                <Link href={`/admin/class/${c.id}/reject?e=${p.id}`} className="btn">거절·안내</Link>
              </div>
            </div>
          );
        })}

        {fix.length > 0 && (
          <>
            <h2>손볼 반</h2>
            {fix.map(({ c, w }) => (
              <Link key={c.id} href={`/admin/class/${c.id}`} className="card ccard">
                <div className="row"><b className="grow">{c.name}</b><span className="badge">{STATUS_KO[c.status]}</span></div>
                <div className="meta">{w.map((x) => <span key={x} className="chip warn">⚠ {x}</span>)}</div>
              </Link>
            ))}
          </>
        )}
        <p style={{ marginTop: 20 }}><Link href="/admin/classes" className="btn">📚 반 전체 보기 · 새 반 만들기</Link></p>
      </div>
    </>
  );
}
