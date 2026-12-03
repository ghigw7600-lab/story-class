"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db, logEvent } from "@/lib/db";
import { requireOwner } from "@/lib/session";
import { notifyStudent } from "@/lib/notify";
import { origin } from "@/lib/origin";
import { ensurePerson, MSG_APPROVED } from "@/lib/classes";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const back = (f: FormData, m: string) => `/admin/leads?${new URLSearchParams({ ...JSON.parse(str(f, "q") || "{}"), m })}`;

// 단계·메모·놓친 이유 저장
export async function saveLead(f: FormData) {
  const me = await requireOwner();
  const tg = Number(str(f, "tg_id"));
  const stage = str(f, "stage");
  await db().from("bot_users").update({
    lead_stage: ["new", "contacted", "placed", "lost"].includes(stage) ? stage : "new",
    lead_note: str(f, "note") || null,
    lost_reason: stage === "lost" ? str(f, "lost_reason") || null : null,
  }).eq("tg_id", tg);
  await logEvent(me.tg_id, "lead", String(tg), `관심 학생 단계: ${stage}`);
  revalidatePath("/admin/leads");
  redirect(back(f, "saved"));
}

// [반에 넣기] — 무료반은 대표가 고른 것이니 바로 수강 중(+봇 알림), 유료반은 신청 상태(입금 사진 기다림)
export async function placeLead(f: FormData) {
  const me = await requireOwner();
  const tg = Number(str(f, "tg_id"));
  const classId = str(f, "class_id");
  const { data: c } = await db().from("classes").select("id,name,kind").eq("id", classId).maybeSingle();
  if (!tg || !c) redirect(back(f, "noclass"));
  await ensurePerson(tg);
  const free = c.kind === "free";
  const row = free
    ? { status: "active", paid_amount: 0, paid_note: "무료반 · 대표가 반에 넣음", confirmed_at: new Date().toISOString(), confirmed_by: me.tg_id }
    : { status: "applied" };
  const { data: old } = await db().from("enrollments").select("id,status").eq("class_id", classId).eq("tg_id", tg).maybeSingle();
  if (old && (old.status === "active" || old.status === "applied" || old.status === "proof")) redirect(back(f, "already"));
  if (old) await db().from("enrollments").update({ ...row, reason: null, decided_at: null }).eq("id", old.id);
  else await db().from("enrollments").insert({ class_id: classId, tg_id: tg, ...row });
  await db().from("bot_users").update({ lead_stage: "placed" }).eq("tg_id", tg);
  await logEvent(me.tg_id, "place", classId, `관심 학생 ${tg} → ${c.name}`);
  const site = await origin();
  await notifyStudent(tg, free ? MSG_APPROVED(c.name)
    : `📝 ${c.name}\n\nSizni guruhga yozdik. Endi to‘lov chekini yuboring 👇\nМы записали вас в группу. Теперь отправьте чек об оплате 👇`, site);
  revalidatePath("/admin/leads");
  redirect(back(f, "placed"));
}
