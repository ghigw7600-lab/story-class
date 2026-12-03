import Link from "next/link";
import { notFound } from "next/navigation";
import { requireOwner } from "@/lib/session";
import { db } from "@/lib/db";
import { REJECT_REASONS } from "@/lib/classes";
import AdminTop from "../../../AdminTop";
import { rejectEnrollment } from "../../../actions";

// 거절·안내 — 이유를 고르면 그 문구(우즈벡어)가 학생에게 감. '직접 쓰기' 칸에 쓰면 그걸 보냄.
export default async function Reject({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ e?: string; m?: string }> }) {
  await requireOwner();
  const { id } = await params;
  const { e: eid, m } = await searchParams;
  const { data: e } = await db().from("enrollments").select("id,tg_id,status,classes(name)").eq("id", eid ?? "").maybeSingle();
  if (!e) notFound();
  const { data: p } = await db().from("people").select("passport_name,tg_name").eq("tg_id", e.tg_id).maybeSingle();
  const cname = (e.classes as unknown as { name: string } | null)?.name ?? "";
  return (
    <>
      <AdminTop />
      <div className="wrap">
        <p><Link href={`/admin/class/${id}`}>← {cname}</Link></p>
        <h1>거절·안내 보내기</h1>
        <p className="muted">{p?.passport_name ?? p?.tg_name ?? e.tg_id} · {cname}. 보내면 신청은 &apos;거절·안내함&apos;이 되고, 학생은 관심 학생 목록으로 돌아가요.</p>
        {m === "notext" && <div className="notice err">보낼 글이 없어요. 이유를 고르거나 직접 써 주세요.</div>}
        <form action={rejectEnrollment} className="card">
          <input type="hidden" name="enrollment_id" value={e.id} />
          {Object.entries(REJECT_REASONS).map(([k, r], i) => (
            <label key={k} className="choice"><input type="radio" name="why" value={k} defaultChecked={i === 0} />
              <span><b>{r.ko}</b><span className="pre" style={{ display: "block", marginTop: 6 }}>{r.uz}</span></span>
            </label>
          ))}
          <label className="choice"><input type="radio" name="why" value="custom" />
            <span style={{ flex: 1 }}><b>직접 쓰기</b> (우즈벡어·러시아어로 — 여기 쓰면 위 문구 대신 이 글이 가요)
              <textarea className="input" name="text" rows={4} style={{ marginTop: 6 }} />
            </span>
          </label>
          <p className="muted">⚠ 우즈벡어 문구는 현지인 확인 전이에요.</p>
          <button className="btn primary">보내고 정리</button>
        </form>
      </div>
    </>
  );
}
