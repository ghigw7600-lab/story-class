import Link from "next/link";
import { requireOwner } from "@/lib/session";
import { db } from "@/lib/db";
import AdminTop from "../../AdminTop";
import ClassForm from "../../ClassForm";
import { createClass } from "../../actions";

const MSG: Record<string, string> = { noname: "반 이름을 써 주세요.", err: "저장하지 못했어요. Supabase에 0011 SQL을 실행했는지 확인해 주세요." };

export default async function NewClass({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  await requireOwner();
  const { m } = await searchParams;
  const { data: staff } = await db().from("people").select("tg_id,passport_name,tg_name").order("created_at", { ascending: false }).limit(300);
  return (
    <>
      <AdminTop />
      <div className="wrap">
        <p><Link href="/admin/classes">← 반 목록</Link></p>
        <h1>새 반 만들기</h1>
        <p className="muted">저장하면 <b>준비</b> 상태(학생에게 안 보임)로 만들어져요. 학생에게 보이게 하려면 반 화면 위 상태 바에서 [대기 모집 시작] 또는 [신청 열기]를 눌러요.</p>
        {m && MSG[m] && <div className="notice err">{MSG[m]}</div>}
        <ClassForm teachers={staff ?? []} action={createClass} submit="준비 상태로 만들기" />
      </div>
    </>
  );
}
