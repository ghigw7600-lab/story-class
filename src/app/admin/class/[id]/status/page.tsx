import Link from "next/link";
import { notFound } from "next/navigation";
import { requireOwner } from "@/lib/session";
import { db } from "@/lib/db";
import { CLASS_COLS, type ClassRow, type ClassStatus } from "@/lib/types";
import { zoned } from "@/lib/time";
import { STATUS_KO, NEXT, warnings, matchingLeads, MSG_OPEN, MSG_CANCEL } from "@/lib/classes";
import AdminTop from "../../../AdminTop";
import { setClassStatus } from "../../../actions";

// 상태 바꾸기 확인 — 누르기 전에 '바뀌면 일어나는 일'을 보여 줌 (실수로 학생에게 보이는 일 방지)
export const maxDuration = 60;

export default async function StatusConfirm({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ to?: string }> }) {
  await requireOwner();
  const { id } = await params;
  const to = (await searchParams).to as ClassStatus;
  const { data } = await db().from("classes").select(CLASS_COLS).eq("id", id).maybeSingle();
  if (!data) notFound();
  const c = data as ClassRow;
  const ok = NEXT[c.status]?.includes(to);
  const { data: en } = await db().from("enrollments").select("status,paid_amount").eq("class_id", id).in("status", ["applied", "proof", "active"]);
  const list = en ?? [];
  const pending = list.filter((e) => e.status !== "active").length;
  const paidActive = list.filter((e) => e.status === "active" && Number(e.paid_amount ?? 0) > 0).length;
  const leads = to === "open" ? (await matchingLeads(c)).length : 0;
  const warn = warnings({ ...c, status: to }, list.length, zoned("Asia/Tashkent").date);

  const effects: string[] = [];
  if (to === "draft") effects.push("학생 화면에서 사라져요 (신청한 학생 기록은 그대로)", "목요일 모집 글에서 빠져요");
  if (to === "waitlist") effects.push("학생 화면(신청)에는 아직 안 보여요", "학생이 봇 [🎓 수업]을 누르면 대기 명단으로 가서 급수·원하는 수업을 답해요", "신청 받는 반이 없으면 목요일 모집 글은 '곧 열려요 + 대기 명단'으로 나가요");
  if (to === "open") effects.push(
    `학생 화면에 이 반이 보여요 (${c.kind === "free" ? "무료 배지 · 입금 단계 없이 신청 → 대표 승인" : "요금 · 신청 → 입금 사진 → 입금 확인"})`,
    "목요일 20시 모집 글에 들어가요",
    c.enroll_end ? `신청 마감일 ${c.enroll_end}이 지나면 신청 버튼이 닫혀요` : "신청 마감일이 없어요 — [반 정보]에서 넣는 걸 권해요",
  );
  if (to === "running") effects.push("신청이 닫혀요 (학생 화면 '신청 받는 반'에서 빠짐)", pending ? `아직 승인·입금 대기인 ${pending}명은 그대로 남아요 — 명단에서 정리해 주세요` : "승인·입금 대기 학생은 없어요");
  if (to === "closed") effects.push("수업이 끝난 반으로 바뀌어요 — 학생 화면 '내 반'에서 빠지고 기록만 남아요");
  if (to === "cancelled") effects.push(
    `신청한 학생 ${list.length}명을 '그만둠(폐강)'으로 바꾸고 봇으로 안내해요 → 관심 학생 목록으로 돌아가요`,
    ...(paidActive ? [`⚠ 입금 확인된 학생 ${paidActive}명 — 환불이 필요해요 (개강 전이면 전액)`] : []),
  );
  const preview = to === "open" ? MSG_OPEN(c) : to === "cancelled" ? MSG_CANCEL(c) : "";

  return (
    <>
      <AdminTop />
      <div className="wrap">
        <p><Link href={`/admin/class/${id}`}>← {c.name}</Link></p>
        {!ok ? <div className="notice err">지금 상태({STATUS_KO[c.status]})에서는 그렇게 바꿀 수 없어요.</div> : (
          <form action={setClassStatus} className="card">
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="to" value={to} />
            <h1>&apos;{STATUS_KO[to]}&apos;(으)로 바꿀까요?</h1>
            <p className="muted">{c.name} · 지금 {STATUS_KO[c.status]}</p>
            <ul className="effects">
              {effects.map((x) => <li key={x}>{x}</li>)}
              {(to === "open" || to === "running") && warn.map((w) => <li key={w}>⚠ {w} (그래도 바꿀 수 있어요)</li>)}
            </ul>
            {to === "open" && (
              <label className="choice"><input type="checkbox" name="notify" defaultChecked={leads > 0} />
                <span>관심 학생 <b>{leads}명</b>에게 봇으로 &apos;신청 열림&apos; 알림 보내기 <span className="muted">({c.track === "topik" ? "TOPIK·둘 다·모름" : "문화·둘 다·모름"}으로 답한 학생)</span></span>
              </label>
            )}
            {to === "open" && (
              <label className="choice"><input type="checkbox" name="channel" defaultChecked />
                <span>채널(@storytopik)에도 <b>&apos;신청 열림&apos; 카드</b> 올리기 <span className="muted">— 신청 마감일을 넣어 두면 마감 2일 전 20시에 &apos;자리 얼마 안 남음&apos; 글이 자동으로 답장돼요</span></span>
              </label>
            )}
            {preview && <><p className="muted" style={{ marginBottom: 4 }}>학생에게 가는 글</p><div className="pre">{preview}</div></>}
            <div className="row" style={{ marginTop: 12 }}>
              <button className="btn primary">바꾸기</button>
              <Link href={`/admin/class/${id}`} className="btn">그만두기</Link>
            </div>
          </form>
        )}
      </div>
    </>
  );
}
