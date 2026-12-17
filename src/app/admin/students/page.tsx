import Link from "next/link";
import { requireOwner } from "@/lib/session";
import { db } from "@/lib/db";
import { confirmPayment, approveFree } from "../actions";
import { dropRisks } from "@/lib/report";

// 학생 › 수강생 (2026-12-11 새로) — 탭 3개: 입금 확인 · 수강 중 · 끝남. 관심 학생은 옆 작은 탭(/admin/leads)
// 입금 확인 카드는 예전 '오늘 할 일'에서 옮겨 옴. 확인하면 학생에게 봇으로 자동 알림(confirmPayment).
export const dynamic = "force-dynamic";

const MSG: Record<string, string> = { confirmed: "입금 확인 — 학생에게 봇으로 알렸어요.", approved: "승인 — 학생에게 봇으로 알렸어요." };
type En = { id: string; tg_id: number; status: string; class_id: string; confirmed_at: string | null; proof_path: string | null; proof_at: string | null; paid_amount: number | null; reason: string | null; created_at: string;
  classes: { name: string; kind: string; fee: number | null; ends_on: string | null } | null };
type P = { tg_id: number; passport_name: string | null; tg_name: string | null; tg_username: string | null; phone: string | null };
const TABS = [["pay", "입금 확인"], ["active", "수강 중"], ["done", "끝남"]] as const;
const ST = { applied: "신청만 · 사진 아직", proof: "입금 사진 옴", dropped: "그만둠", rejected: "거절" } as Record<string, string>;
const md = (d: string | null) => (d ? `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}` : "—");

export default async function Students({ searchParams }: { searchParams: Promise<{ tab?: string; m?: string }> }) {
  await requireOwner();
  const sp = await searchParams;
  const tab = (TABS.find(([k]) => k === sp.tab)?.[0] ?? "pay") as (typeof TABS)[number][0];
  const sb = db();
  const { data } = await sb.from("enrollments")
    .select("id,tg_id,status,class_id,confirmed_at,proof_path,proof_at,paid_amount,reason,created_at,classes(name,kind,fee,ends_on)")
    .in("status", ["applied", "proof", "active", "dropped", "rejected"]).order("created_at", { ascending: false }).limit(500);
  const all = ((data ?? []) as unknown as En[]).filter((e) => e.classes);
  const groups = {
    pay: all.filter((e) => e.status === "applied" || e.status === "proof").reverse(),
    active: all.filter((e) => e.status === "active"),
    done: all.filter((e) => e.status === "dropped" || e.status === "rejected"),
  };
  const list = groups[tab];
  const ids = [...new Set(list.map((e) => e.tg_id))];
  const [{ data: ppl }, prog] = await Promise.all([
    ids.length ? sb.from("people").select("tg_id,passport_name,tg_name,tg_username,phone").in("tg_id", ids) : Promise.resolve({ data: [] }),
    tab === "active" && ids.length ? sb.from("lesson_progress").select("tg_id,finished,score").in("tg_id", ids) : Promise.resolve({ data: [] }),
  ]);
  const risks = tab === "active" ? new Map((await dropRisks(list.map((e) => ({ tg_id: e.tg_id, since: (e.confirmed_at ?? e.created_at).slice(0, 10) })))).map((r) => [r.tg_id, r])) : new Map();
  const pmap = new Map(((ppl ?? []) as P[]).map((p) => [p.tg_id, p]));
  const name = (id: number) => pmap.get(id)?.passport_name || pmap.get(id)?.tg_name || String(id);
  const stat = new Map<number, { done: number; sum: number; n: number }>();
  for (const r of (prog.data ?? []) as { tg_id: number; finished: boolean; score: number | null }[]) {
    const s = stat.get(r.tg_id) ?? { done: 0, sum: 0, n: 0 };
    if (r.finished && r.score != null) s.done++;
    if (r.score != null) { s.sum += r.score; s.n++; }
    stat.set(r.tg_id, s);
  }
  const links = new Map<string, string>();
  if (tab === "pay") {
    await Promise.all(list.filter((e) => e.proof_path).map(async (e) => {
      const { data: u } = await sb.storage.from("proofs").createSignedUrl(e.proof_path!, 600);
      if (u?.signedUrl) links.set(e.id, u.signedUrl);
    }));
  }

  return (
    <div className="wrap wide">
      <h1>수강생</h1>
      {tab === "active" && list.length ? <p className="muted">이름을 누르면 결제·주차별 성적표·맞힌/틀린 문제가 보여요. 노란 표시 = 최근 7일에 2일 넘게 안 했거나 4일 넘게 쉰 학생.</p> : null}
      {sp.m && MSG[sp.m] && <div className="notice ok">{MSG[sp.m]}</div>}
      <nav className="seg" aria-label="수강생 상태">
        {TABS.map(([k, l]) => (
          <Link key={k} href={k === "pay" ? "/admin/students" : `/admin/students?tab=${k}`} aria-current={tab === k ? "page" : undefined}>{l} <span className="n">{groups[k].length}</span></Link>
        ))}
      </nav>

      {!list.length ? (
        <div className="card empty-q"><b>{tab === "pay" ? "확인할 입금이 없어요." : tab === "active" ? "수강 중인 학생이 없어요." : "끝난 학생이 없어요."}</b></div>
      ) : tab === "pay" ? (
        list.map((e) => {
          const p = pmap.get(e.tg_id);
          const free = e.classes!.kind === "free";
          const back = `/admin/students?m=${free ? "approved" : "confirmed"}`;
          return (
            <article key={e.id} id={`e-${e.id}`} className="card pay">
              <div className="pay-h">
                <div>
                  <p className="pay-n"><Link href={`/admin/students/${e.tg_id}`}>{name(e.tg_id)}</Link></p>
                  <p className="muted">{e.classes!.name}{free ? " · 무료반" : e.classes!.fee ? ` · ${e.classes!.fee.toLocaleString()}원` : ""} · 신청 {md(e.created_at)}
                    {p?.tg_username ? <> · <a href={`https://t.me/${p.tg_username}`} target="_blank" rel="noopener">@{p.tg_username}</a></> : null}{p?.phone ? ` · ${p.phone}` : ""}</p>
                </div>
                <span className={`badge ${e.status === "proof" || free ? "check" : ""}`}>{free ? "승인 대기" : ST[e.status]}</span>
              </div>
              {links.get(e.id) ? (
                <a href={links.get(e.id)} target="_blank" rel="noopener" className="pay-img"><img src={links.get(e.id)} alt={`${name(e.tg_id)} 입금 사진`} width={240} height={240} /></a>
              ) : null}
              <div className="pay-act">
                {free ? (
                  <form action={approveFree}><input type="hidden" name="enrollment_id" value={e.id} /><input type="hidden" name="back" value={back} /><button className="btn primary">승인 — 강의실 열기</button></form>
                ) : (
                  <form action={confirmPayment} className="pay-form">
                    <input type="hidden" name="enrollment_id" value={e.id} /><input type="hidden" name="back" value={back} />
                    <label>받은 금액<input className="input" name="paid_amount" inputMode="numeric" defaultValue={e.classes!.fee ?? ""} /></label>
                    <label>메모<input className="input" name="paid_note" placeholder="예: 국내 이체 · 해외송금" /></label>
                    <button className="btn primary" disabled={e.status !== "proof"}>입금 확인 — 강의실 열기</button>
                  </form>
                )}
                <Link href={`/admin/class/${e.class_id}/reject?e=${e.id}`} className="btn-text">다시 요청·거절</Link>
              </div>
            </article>
          );
        })
      ) : (
        <div className="tbl">
          <table className="grid">
            <thead><tr><th scope="col">이름</th><th scope="col">반</th>{tab === "active" ? <><th scope="col">완료한 수업</th><th scope="col">평균 맞힘</th><th scope="col">종강</th></> : <><th scope="col">상태</th><th scope="col">이유</th></>}</tr></thead>
            <tbody>
              {list.map((e) => {
                const s = stat.get(e.tg_id);
                return (
                  <tr key={e.id}>
                    <td><Link href={`/admin/students/${e.tg_id}`}><b>{name(e.tg_id)}</b></Link>{risks.get(e.tg_id) ? <span className="badge check" style={{ marginLeft: 8 }}>{risks.get(e.tg_id)!.missed ? `${risks.get(e.tg_id)!.missed}일 안 함` : "4일+ 쉼"}</span> : null}{pmap.get(e.tg_id)?.tg_username ? <> <a href={`https://t.me/${pmap.get(e.tg_id)!.tg_username}`} target="_blank" rel="noopener" className="muted">@{pmap.get(e.tg_id)!.tg_username}</a></> : null}</td>
                    <td><Link href={`/admin/class/${e.class_id}`}>{e.classes!.name}</Link></td>
                    {tab === "active" ? (
                      <><td>{s?.done ?? 0}개</td><td>{s?.n ? `${Math.round((s.sum / s.n) * 10) / 10}개` : "—"}</td><td>{md(e.classes!.ends_on)}</td></>
                    ) : (
                      <><td>{ST[e.status]}</td><td>{e.reason ?? "—"}</td></>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
