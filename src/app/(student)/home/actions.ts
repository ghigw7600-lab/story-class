"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db, logEvent } from "@/lib/db";
import { requireMe } from "@/lib/session";
import { notifyOwners } from "@/lib/notify";
import { origin } from "@/lib/origin";
import { levelRequired, myLevel, payOpen } from "@/lib/enroll";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function saveProfile(f: FormData) {
  const me = await requireMe();
  const name = str(f, "passport_name").replace(/\s+/g, " ").toUpperCase();
  if (!/^[A-Z' -]{3,80}$/.test(name)) redirect("/home?m=name");
  const phone = str(f, "phone").replace(/[^\d+]/g, "").slice(0, 20) || null;
  await db().from("people").update({ passport_name: name, phone }).eq("tg_id", me.tg_id);
  await logEvent(me.tg_id, "profile", String(me.tg_id), `여권 이름: ${name}${phone ? ` · 전화 ${phone}` : ""}`);
  revalidatePath("/home");
  redirect("/home");
}

export async function setLang(f: FormData) {
  const me = await requireMe();
  const lang = str(f, "lang") === "ru" ? "ru" : "uz";
  await db().from("people").update({ lang }).eq("tg_id", me.tg_id);
  revalidatePath("/home");
}

export async function applyClass(f: FormData) {
  const me = await requireMe();
  const classId = str(f, "class_id");
  const { data: c } = await db().from("classes").select("id,name,status,capacity,kind,enroll_end").eq("id", classId).maybeSingle();
  // 수준 테스트를 봐야 신청 가능 (관리 [설정]에서 끌 수 있음)
  if (me.role !== "owner" && (await levelRequired()) && !(await myLevel(me.tg_id))) redirect("/home?m=level");
  // 신청은 '신청 받는 중'인 반만, 신청 마감일 전까지 (2026-12-03)
  const todayTk = new Date(Date.now() + 5 * 3600_000).toISOString().slice(0, 10);
  if (!c || c.status !== "open" || (c.enroll_end && c.enroll_end < todayTk)) redirect("/home?m=closed");
  const { count } = await db().from("enrollments").select("id", { count: "exact", head: true }).eq("class_id", classId).eq("status", "active");
  if ((count ?? 0) >= c.capacity) redirect("/home?m=full");
  const { data: old } = await db().from("enrollments").select("id,status,created_at").eq("class_id", classId).eq("tg_id", me.tg_id).maybeSingle();
  const lapsed = old?.status === "applied" && c.kind !== "free" && !payOpen(old.created_at); // 기한 지났는데 아직 정리 전
  if (old && old.status !== "dropped" && !lapsed) redirect("/home");
  // 다시 신청 = 새 주문: 24시간 입금 기한도 지금부터
  if (old) await db().from("enrollments").update({ status: "applied", proof_path: null, proof_at: null, reason: null, decided_at: null, created_at: new Date().toISOString() }).eq("id", old.id);
  else await db().from("enrollments").insert({ class_id: classId, tg_id: me.tg_id });
  await logEvent(me.tg_id, "apply", classId, c.name);
  const free = c.kind === "free";
  await notifyOwners(free
    ? `📝 무료반 신청 — 승인 대기\n${me.passport_name ?? me.tg_name} → ${c.name}\n텔레그램으로 짧게 대화해 급수를 확인한 뒤 [✔ 승인] 또는 [거절·안내]를 눌러 주세요.`
    : `📝 새 수강 신청\n${me.passport_name ?? me.tg_name} → ${c.name}\n입금 사진이 오면 다시 알려 드려요.`, await origin());
  revalidatePath("/home");
  redirect(free ? "/home?m=free_applied" : "/home?m=applied");
}

export async function uploadProof(f: FormData) {
  const me = await requireMe();
  const enrollId = str(f, "enrollment_id");
  const file = f.get("file");
  if (!(file instanceof File) || file.size === 0) redirect("/home?m=nofile");
  if (file.size > 4 * 1024 * 1024) redirect("/home?m=big"); // Vercel 요청 한도 4.5MB — 사진은 휴대폰에서 줄여 보냄(ProofInput)
  const { data: e } = await db().from("enrollments").select("id,tg_id,status,class_id,created_at,classes(name)").eq("id", enrollId).maybeSingle();
  if (!e || e.tg_id !== me.tg_id || e.status === "dropped" || e.status === "rejected") redirect("/home");
  if (e.status === "applied" && !payOpen(e.created_at)) redirect("/home?m=expired");
  const ext = (file.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "jpg";
  const path = `${me.tg_id}/${e.id}-${Date.now()}.${ext}`;
  const up = await db().storage.from("proofs").upload(path, file, { contentType: file.type || "image/jpeg" });
  if (up.error) redirect("/home?m=upload");
  await db().from("enrollments").update({ proof_path: path, proof_at: new Date().toISOString(), ...(e.status === "active" ? {} : { status: "proof" }) }).eq("id", e.id);
  const className = (e.classes as unknown as { name: string } | null)?.name ?? "";
  await logEvent(me.tg_id, "proof", e.id, className);
  await notifyOwners(`💳 입금 사진 도착\n${me.passport_name ?? me.tg_name} → ${className}\n관리 화면에서 확인 후 [입금 확인]을 눌러 주세요.`, await origin());
  revalidatePath("/home");
  redirect("/home?m=proof");
}
