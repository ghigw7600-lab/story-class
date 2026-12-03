import Link from "next/link";
import { requireOwner } from "@/lib/session";
import { db } from "@/lib/db";
import { CLASS_COLS, type ClassRow, type ClassStatus } from "@/lib/types";
import { DAY_KO, hhmm, zoned } from "@/lib/time";
import { STATUS_KO, STATUS_HINT, TRACK_KO, warnings, classCounts } from "@/lib/classes";
import AdminTop from "../AdminTop";

// 📚 반 목록 — 상태별로 묶고, 손볼 곳은 경고로. 끝남·폐강은 접어 둠.
const GROUPS: { title: string; st: ClassStatus[] }[] = [
  { title: "신청 받는 중", st: ["open"] },
  { title: "수업 중", st: ["running"] },
  { title: "준비 · 대기 모집 (학생은 신청 못 함)", st: ["draft", "waitlist"] },
];

export default async function Classes() {
  await requireOwner();
  const sb = db();
  const [{ data }, count, { count: leads }] = await Promise.all([
    sb.from("classes").select(CLASS_COLS).order("starts_on", { ascending: true, nullsFirst: false }).order("created_at", { ascending: false }),
    classCounts(),
    sb.from("bot_users").select("tg_id", { count: "exact", head: true }).not("waitlist_at", "is", null).in("lead_stage", ["new", "contacted"]),
  ]);
  const cls = (data ?? []) as ClassRow[];
  const today = zoned("Asia/Tashkent").date;

  const Card = ({ c }: { c: ClassRow }) => {
    const n = count(c.id);
    const w = warnings(c, n.active + n.pending, today);
    return (
      <Link href={`/admin/class/${c.id}`} className="card ccard">
        <div className="row">
          <b className="grow">{c.name}</b>
          <span className="badge">{STATUS_KO[c.status]}</span>
        </div>
        <div className="meta">
          {c.kind === "free" ? <span className="chip free">무료</span> : <span className="chip">유료</span>}
          <span className="chip">{TRACK_KO[c.track]}</span>
          {c.min_level ? <span className="chip">{c.min_level}급+</span> : null}
          {w.map((x) => <span key={x} className="chip warn">⚠ {x}</span>)}
        </div>
        <p className="muted" style={{ margin: "6px 0 0" }}>
          수강 {n.active}명{n.pending ? ` · 승인·입금 대기 ${n.pending}명` : ""} · 최소 {c.min_students ?? "-"} · 정원 {c.capacity}
          {c.days.length ? ` · ${c.days.map((d) => DAY_KO[d]).join("·")} ${hhmm(c.start_time)}` : ""}
          {c.starts_on ? ` · 개강 ${c.starts_on.slice(5).replace("-", "/")}` : ""}
        </p>
      </Link>
    );
  };

  const ended = cls.filter((c) => c.status === "closed" || c.status === "cancelled");
  return (
    <>
      <AdminTop />
      <div className="wrap wide">
        <div className="row">
          <h1 className="grow">📚 반</h1>
          <Link href="/admin/classes/new" className="btn primary">+ 새 반</Link>
        </div>
        <p className="muted">관심 학생(대기 명단) {leads ?? 0}명 · <Link href="/admin/leads">🙋 관심 학생 보기</Link></p>

        {!cls.length && <div className="card muted">아직 반이 없어요. [+ 새 반]으로 만들면 '준비'(학생에게 안 보임) 상태로 시작해요.</div>}
        {GROUPS.map((g) => {
          const list = cls.filter((c) => g.st.includes(c.status));
          if (!list.length) return null;
          return (
            <section key={g.title}>
              <h2>{g.title} <span className="muted">({list.length})</span></h2>
              <p className="muted" style={{ marginTop: -4 }}>{g.st.map((s) => `${STATUS_KO[s]}: ${STATUS_HINT[s]}`).join(" · ")}</p>
              {list.map((c) => <Card key={c.id} c={c} />)}
            </section>
          );
        })}
        {!cls.some((c) => c.status === "open") && cls.length > 0 && (
          <p className="notice">지금 '신청 받는 중'인 반이 없어요 → 학생이 봇에서 [🎓 수업]을 누르면 대기 명단(급수·원하는 수업 질문)으로 가요.</p>
        )}
        {ended.length > 0 && (
          <details className="fold">
            <summary>▸ 끝남 · 폐강 ({ended.length})</summary>
            {ended.map((c) => <Card key={c.id} c={c} />)}
          </details>
        )}
      </div>
    </>
  );
}
