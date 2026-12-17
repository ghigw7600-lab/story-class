import Link from "next/link";
import { requireOwner } from "@/lib/session";
import { db } from "@/lib/db";
import { kstToday } from "@/lib/daily";
import { md } from "@/lib/report";

// 학생 › 결제 장부 (2026-12-17) — 원장이 [입금 확인]한 기록을 달별로. 금액은 확인할 때 적은 '받은 금액'.
export const dynamic = "force-dynamic";

type Row = { id: string; tg_id: number; status: string; paid_amount: number | null; paid_note: string | null; confirmed_at: string; class_id: string; classes: { name: string; kind: string } | null };
const kst = (iso: string) => new Date(Date.parse(iso) + 9 * 3600_000).toISOString().slice(0, 10);
const shift = (ym: string, n: number) => { const [y, m] = ym.split("-").map(Number); const d = new Date(Date.UTC(y, m - 1 + n, 1)); return d.toISOString().slice(0, 7); };

export default async function Ledger({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  await requireOwner();
  const sp = await searchParams;
  const ym = /^\d{4}-\d{2}$/.test(sp.m ?? "") ? sp.m! : kstToday().slice(0, 7);
  const from = new Date(`${ym}-01T00:00:00+09:00`).toISOString();
  const to = new Date(`${shift(ym, 1)}-01T00:00:00+09:00`).toISOString();
  const sb = db();
  const { data } = await sb.from("enrollments").select("id,tg_id,status,paid_amount,paid_note,confirmed_at,class_id,classes(name,kind)")
    .not("confirmed_at", "is", null).gte("confirmed_at", from).lt("confirmed_at", to).order("confirmed_at", { ascending: false });
  const rows = ((data ?? []) as unknown as Row[]).filter((r) => r.classes?.kind !== "free");
  const ids = [...new Set(rows.map((r) => r.tg_id))];
  const { data: ppl } = ids.length ? await sb.from("people").select("tg_id,passport_name,tg_name").in("tg_id", ids) : { data: [] };
  const pname = new Map(((ppl ?? []) as { tg_id: number; passport_name: string | null; tg_name: string | null }[]).map((p) => [p.tg_id, p.passport_name || p.tg_name || String(p.tg_id)]));
  const total = rows.reduce((s, r) => s + (r.paid_amount ?? 0), 0);
  const noAmt = rows.filter((r) => r.paid_amount == null).length;
  const byClass = new Map<string, { name: string; n: number; sum: number }>();
  for (const r of rows) { const c = byClass.get(r.class_id) ?? { name: r.classes?.name ?? "—", n: 0, sum: 0 }; c.n++; c.sum += r.paid_amount ?? 0; byClass.set(r.class_id, c); }
  const [y, m] = ym.split("-");

  return (
    <div className="wrap wide">
      <h1>결제 장부</h1>
      <nav className="row" aria-label="달 바꾸기" style={{ marginBottom: 24 }}>
        <Link className="btn small" href={`/admin/ledger?m=${shift(ym, -1)}`}>← 지난달</Link>
        <b style={{ fontSize: 18 }}>{y}년 {Number(m)}월</b>
        {ym < kstToday().slice(0, 7) ? <Link className="btn small" href={`/admin/ledger?m=${shift(ym, 1)}`}>다음 달 →</Link> : null}
      </nav>

      <div className="kpis three">
        <div className="kpi"><span className="k">받은 금액 (입금 확인 기준)</span><span className="v">{total.toLocaleString()}<small>원</small></span></div>
        <div className="kpi"><span className="k">입금 확인한 건수</span><span className="v">{rows.length}<small>건</small></span></div>
        <Link href="/admin/students?tab=pay" className="kpi"><span className="k">확인 기다리는 입금</span><span className="v">보기</span></Link>
      </div>
      {noAmt ? <div className="notice">금액을 안 적고 확인한 건이 {noAmt}건 있어요 — 합계에서 빠졌어요.</div> : null}

      {!rows.length ? <div className="card empty-q"><b>이 달에 입금 확인한 기록이 없어요.</b></div> : (
        <>
          <h2>반별</h2>
          <div className="tbl"><table className="grid">
            <thead><tr><th scope="col">반</th><th scope="col">건수</th><th scope="col">금액</th></tr></thead>
            <tbody>{[...byClass.entries()].map(([id, c]) => <tr key={id}><td><Link href={`/admin/class/${id}`}>{c.name}</Link></td><td>{c.n}건</td><td>{c.sum.toLocaleString()}원</td></tr>)}</tbody>
          </table></div>

          <h2>건별</h2>
          <div className="tbl"><table className="grid">
            <thead><tr><th scope="col">확인한 날</th><th scope="col">학생</th><th scope="col">반</th><th scope="col">금액</th><th scope="col">메모</th><th scope="col">지금 상태</th></tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.id}>
                <td>{md(kst(r.confirmed_at))}</td>
                <td><Link href={`/admin/students/${r.tg_id}`}>{pname.get(r.tg_id) ?? r.tg_id}</Link></td>
                <td>{r.classes?.name ?? "—"}</td>
                <td>{r.paid_amount == null ? "—" : `${r.paid_amount.toLocaleString()}원`}</td>
                <td>{r.paid_note ?? "—"}</td>
                <td>{r.status === "active" ? "수강 중" : r.status === "dropped" ? "그만둠" : r.status}</td>
              </tr>
            ))}</tbody>
          </table></div>
          <p className="muted">환불은 여기서 빠지지 않아요 — 환불했으면 학생 메모에 적어 두세요.</p>
        </>
      )}
    </div>
  );
}
