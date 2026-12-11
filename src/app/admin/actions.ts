"use server";
import { redirect } from "next/navigation";
import { postClassOpen } from "@/lib/classpost";
import { revalidatePath } from "next/cache";
import { db, logEvent } from "@/lib/db";
import { requireOwner } from "@/lib/session";
import { notifyStudent } from "@/lib/notify";
import { origin } from "@/lib/origin";
import { CLASS_COLS, type ClassRow, type ClassStatus } from "@/lib/types";
import { NEXT, STATUS_KO, MSG_OPEN, MSG_CANCEL, MSG_APPROVED, REJECT_REASONS, matchingLeads, sendMany, type RejectReason } from "@/lib/classes";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const num = (f: FormData, k: string) => { const v = str(f, k).replace(/[,\s]/g, ""); return v === "" ? null : Number(v); };
const now = () => new Date().toISOString();

function classFields(f: FormData) {
  const z = str(f, "zoom_url");
  const zoom = /^https:\/\/\S+$/i.test(z) ? z : "";   // https:// 로 시작하는 링크만
  const kind = str(f, "kind") === "free" ? "free" : "paid";
  return {
    name: str(f, "name"),
    kind,
    track: str(f, "track") === "topik" ? "topik" : "culture",
    min_level: num(f, "min_level") || null,
    level: str(f, "level") || null,
    term: str(f, "term") || null,
    intro_uz: str(f, "intro_uz") || null,
    intro_ru: str(f, "intro_ru") || null,
    days: f.getAll("days").map(Number).filter((d) => d >= 1 && d <= 7).sort(),
    start_time: str(f, "start_time") || null,
    minutes: num(f, "minutes") ?? 90,
    tz: str(f, "tz") || "Asia/Tashkent",
    starts_on: str(f, "starts_on") || null,
    ends_on: str(f, "ends_on") || null,
    enroll_end: str(f, "enroll_end") || null,
    capacity: num(f, "capacity") ?? 12,
    min_students: num(f, "min_students"),
    fee: kind === "free" ? null : num(f, "fee"),
    fee_note: kind === "free" ? null : str(f, "fee_note") || null,
    zoom_url: zoom || null,
    teacher_tg: num(f, "teacher_tg"),
    memo: str(f, "memo") || null,
  };
}

// 새 반은 늘 '준비'(학생에게 안 보임)로 시작
export async function createClass(f: FormData) {
  const me = await requireOwner();
  const v = classFields(f);
  if (!v.name) redirect("/admin/classes/new?m=noname");
  const { data, error } = await db().from("classes").insert({ ...v, status: "draft" }).select("id").single();
  if (error) redirect(`/admin/classes/new?m=err`);
  await logEvent(me.tg_id, "class", data.id, `반 만들기(준비): ${v.name}`);
  revalidatePath("/admin/classes");
  redirect(`/admin/class/${data.id}?m=created`);
}

export async function updateClass(f: FormData) {
  const me = await requireOwner();
  const id = str(f, "id");
  const v = classFields(f);
  if (!v.name) redirect(`/admin/class/${id}?tab=info&m=noname`);
  if (v.teacher_tg) await db().from("people").update({ role: "teacher" }).eq("tg_id", v.teacher_tg).eq("role", "student");
  await db().from("classes").update(v).eq("id", id);
  await logEvent(me.tg_id, "class", id, `반 고침: ${v.name}`);
  revalidatePath(`/admin/class/${id}`);
  redirect(`/admin/class/${id}?tab=info&m=saved`);
}

// 반 상태 바꾸기 — 확인 화면(/admin/class/[id]/status)에서 옴
export async function setClassStatus(f: FormData) {
  const me = await requireOwner();
  const id = str(f, "id");
  const to = str(f, "to") as ClassStatus;
  const { data } = await db().from("classes").select(CLASS_COLS).eq("id", id).maybeSingle();
  if (!data) redirect("/admin/classes");
  const c = data as ClassRow;
  if (!NEXT[c.status].includes(to)) redirect(`/admin/class/${id}?m=badstatus`);
  await db().from("classes").update({ status: to }).eq("id", id);
  let extra = "";
  const site = await origin();

  // 신청 열기 → 맞는 관심 학생에게 알림
  if (to === "open" && f.get("notify")) {
    const leads = await matchingLeads(c);
    const sent = await sendMany(leads.map((l) => l.tg_id), MSG_OPEN({ ...c, status: to }),
      site ? { inline_keyboard: [[{ text: "📝 Yozilish · Записаться", web_app: { url: `${site}/app` } }]] } : undefined);
    extra = ` · 관심 학생 알림 ${sent}/${leads.length}명`;
  }
  // 신청 열기 → 채널에도 '신청 열림' 카드 (마감 2일 전엔 evening cron이 답장으로 '자리 얼마 안 남음')
  if (to === "open" && f.get("channel")) {
    const r = await postClassOpen(c).catch((e) => `채널 글 오류: ${String(e).slice(0, 60)}`);
    extra += ` · ${r}`;
  }
  // 폐강 → 신청자 정리 + 안내 + 관심 학생으로 되돌림
  if (to === "cancelled") {
    const { data: en } = await db().from("enrollments").select("id,tg_id,status,paid_amount").eq("class_id", id).in("status", ["applied", "proof", "active"]);
    const list = en ?? [];
    for (const e of list) {
      await db().from("enrollments").update({ status: "dropped", reason: "폐강", decided_at: now() }).eq("id", e.id);
      await backToLeads(e.tg_id, c.track === "topik" ? "topik" : null);
    }
    const sent = await sendMany(list.map((e) => e.tg_id), MSG_CANCEL(c));
    const paid = list.filter((e) => e.status === "active" && Number(e.paid_amount ?? 0) > 0).length;
    extra = ` · 신청자 안내 ${sent}/${list.length}명${paid ? ` · ⚠ 환불 확인 ${paid}명` : ""}`;
  }
  await logEvent(me.tg_id, "class_status", id, `${c.name}: ${STATUS_KO[c.status]} → ${STATUS_KO[to]}${extra}`);
  revalidatePath("/admin/classes");
  revalidatePath(`/admin/class/${id}`);
  redirect(`/admin/class/${id}?m=status&n=${encodeURIComponent(`${STATUS_KO[to]}(으)로 바꿨어요${extra}`)}`);
}

// 관심 학생 목록으로 되돌리기 (거절·폐강)
async function backToLeads(tgId: number, want: "topik" | null) {
  const { data: u } = await db().from("bot_users").select("tg_id,waitlist_at").eq("tg_id", tgId).maybeSingle();
  const patch = { lead_stage: "new", ...(want ? { want } : {}), ...(u?.waitlist_at ? {} : { waitlist_at: now() }) };
  if (u) await db().from("bot_users").update(patch).eq("tg_id", tgId);
  else {
    const { data: p } = await db().from("people").select("tg_name,tg_username").eq("tg_id", tgId).maybeSingle();
    await db().from("bot_users").insert({ tg_id: tgId, first_name: p?.tg_name ?? null, username: p?.tg_username ?? null, source: "class", ...patch });
  }
}

const enrollOf = async (id: string) => {
  const { data } = await db().from("enrollments").select("id,tg_id,status,class_id,classes(name,kind,track)").eq("id", id).maybeSingle();
  return data as unknown as { id: string; tg_id: number; status: string; class_id: string; classes: { name: string; kind: string; track: string } | null } | null;
};

// [입금 확인] (유료반) → 수업 입장 열림 + 학생에게 봇 알림
export async function confirmPayment(f: FormData) {
  const me = await requireOwner();
  const id = str(f, "enrollment_id");
  const e = await enrollOf(id);
  if (!e || e.status === "dropped" || e.status === "rejected") redirect("/admin");
  const amount = num(f, "paid_amount");
  const note = str(f, "paid_note") || null;
  await db().from("enrollments").update({ status: "active", paid_amount: amount, paid_note: note, confirmed_at: now(), confirmed_by: me.tg_id }).eq("id", id);
  const name = e.classes?.name ?? "";
  await logEvent(me.tg_id, "confirm", id, `${name} · ${amount ?? "-"} ${note ?? ""}`);
  await db().from("bot_users").update({ lead_stage: "placed" }).eq("tg_id", e.tg_id);
  await notifyStudent(e.tg_id, `✅ To'lov tasdiqlandi · Оплата подтверждена\n${name}\n\nDars vaqtida "Darsga kirish" tugmasini bosing.\nВо время урока нажмите «Войти на урок».`, await origin());
  revalidatePath("/admin");
  redirect(str(f, "back") || "/admin/students?m=confirmed");
}

// [✔ 승인] (무료반) — 급수·성격 확인 뒤
export async function approveFree(f: FormData) {
  const me = await requireOwner();
  const id = str(f, "enrollment_id");
  const e = await enrollOf(id);
  if (!e || e.status === "dropped" || e.status === "rejected") redirect("/admin");
  await db().from("enrollments").update({ status: "active", paid_amount: 0, paid_note: "무료반 승인", confirmed_at: now(), confirmed_by: me.tg_id }).eq("id", id);
  const name = e.classes?.name ?? "";
  await logEvent(me.tg_id, "approve", id, `무료반 승인: ${name}`);
  await db().from("bot_users").update({ lead_stage: "placed" }).eq("tg_id", e.tg_id);
  await notifyStudent(e.tg_id, MSG_APPROVED(name), await origin());
  revalidatePath("/admin");
  redirect(str(f, "back") || "/admin/students?m=approved");
}

export async function dropEnrollment(f: FormData) {
  const me = await requireOwner();
  const id = str(f, "enrollment_id");
  const reason = str(f, "reason") || "사유 없음";
  const { data: e } = await db().from("enrollments").select("class_id").eq("id", id).maybeSingle();
  await db().from("enrollments").update({ status: "dropped", reason, decided_at: now() }).eq("id", id);
  await logEvent(me.tg_id, "drop", id, reason);
  revalidatePath("/admin");
  redirect(e ? `/admin/class/${e.class_id}?m=dropped` : "/admin");
}

// [거절·안내] — 이유를 고르면 우즈벡어 봇 안내 + 관심 학생으로 되돌림
export async function rejectEnrollment(f: FormData) {
  const me = await requireOwner();
  const id = str(f, "enrollment_id");
  const why = str(f, "why") as RejectReason;
  const e = await enrollOf(id);
  if (!e) redirect("/admin");
  const preset = why !== "custom" ? REJECT_REASONS[why as keyof typeof REJECT_REASONS] : null;
  const text = (str(f, "text") || preset?.uz || "").slice(0, 3500);
  if (!text) redirect(`/admin/class/${e.class_id}/reject?e=${id}&m=notext`);
  await db().from("enrollments").update({ status: "rejected", reason: preset?.ko ?? "직접 쓴 안내", decided_at: now() }).eq("id", id);
  await backToLeads(e.tg_id, why === "topik" ? "topik" : null);
  const r = (await notifyStudent(e.tg_id, text)) as { ok?: boolean };
  await logEvent(me.tg_id, "reject", id, `${e.classes?.name ?? ""} · ${preset?.ko ?? "직접 쓴 안내"}${r?.ok ? "" : " · 봇 안내 실패"}`);
  revalidatePath("/admin");
  redirect(`/admin/class/${e.class_id}?m=${r?.ok ? "rejected" : "rejected_nobot"}`);
}

// [다른 반으로]
export async function moveEnrollment(f: FormData) {
  const me = await requireOwner();
  const id = str(f, "enrollment_id");
  const to = str(f, "to_class");
  const e = await enrollOf(id);
  if (!e || !to || to === e.class_id) redirect(e ? `/admin/class/${e.class_id}` : "/admin");
  const { data: dup } = await db().from("enrollments").select("id").eq("class_id", to).eq("tg_id", e.tg_id).maybeSingle();
  if (dup) redirect(`/admin/class/${e.class_id}?m=dup`);
  await db().from("enrollments").update({ class_id: to }).eq("id", id);
  await logEvent(me.tg_id, "move", id, `${e.classes?.name ?? ""} → ${to}`);
  revalidatePath("/admin");
  redirect(`/admin/class/${to}?m=moved`);
}
