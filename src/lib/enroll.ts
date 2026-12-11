import "server-only";
import { db, logEvent } from "./db";
import { getSetting } from "./settings";
import { notifyStudent } from "./notify";

// 수강 신청 규칙 (2026-12-11 대표)
// ① 수준 테스트를 봐야 신청 가능 — 관리 [설정]에서 언제든 끌 수 있음(settings level_required)
// ② 유료반: 신청 = '입금 대기', 24시간 안에 입금 사진을 올려야 함. 지나면 신청 취소(dropped, 다시 신청 가능)
//    무통장입금처럼: 입금 대기 → (사진) 수강 신청 완료·입금 확인 중 → (원장 확인) 수강 중

export const PAY_HOURS = 24;

export const levelRequired = async () => (await getSetting("level_required", "on")) === "on";

/** 수준 테스트 결과(봇 ?start=lv_N 으로 기록). 없으면 null */
export async function myLevel(tgId: number): Promise<string | null> {
  const { data } = await db().from("bot_users").select("topik_level").eq("tg_id", tgId).maybeSingle();
  return (data?.topik_level as string | null) ?? null;
}

/** 입금 마감 시각 (신청 시각 + 24시간) */
export const payDeadline = (createdAt: string) => new Date(new Date(createdAt).getTime() + PAY_HOURS * 3600_000);

/** 아직 기한 안의 '입금 대기'인가 */
export const payOpen = (createdAt: string) => payDeadline(createdAt).getTime() > Date.now();

/** 한국 시간 "12/12 19:40" */
export const kstShort = (d: Date) => {
  const k = new Date(d.getTime() + 9 * 3600_000);
  return `${k.getUTCMonth() + 1}/${k.getUTCDate()} ${String(k.getUTCHours()).padStart(2, "0")}:${String(k.getUTCMinutes()).padStart(2, "0")}`;
};

/** 기한 지난 '입금 대기'를 정리 — 예약 실행(tick)마다. 학생에게 봇으로 한 번 알림 */
export async function expireUnpaid(origin?: string): Promise<string | null> {
  const cut = new Date(Date.now() - PAY_HOURS * 3600_000).toISOString();
  const { data } = await db().from("enrollments")
    .select("id, tg_id, class_id, classes(name, kind)")
    .eq("status", "applied").lt("created_at", cut).limit(50);
  type Row = { id: string; tg_id: number; class_id: string; classes: { name: string; kind: string | null } | null };
  const rows = ((data ?? []) as unknown as Row[]).filter((r) => r.classes?.kind !== "free");
  for (const r of rows) {
    const { error } = await db().from("enrollments")
      .update({ status: "dropped", reason: "입금 기한(24시간) 지남", decided_at: new Date().toISOString() })
      .eq("id", r.id).eq("status", "applied");
    if (error) continue;
    await logEvent(r.tg_id, "expire", r.id, r.classes?.name ?? "");
    // 우즈벡어·러시아어 — 현지인 확인 필요
    await notifyStudent(r.tg_id,
      `⏰ ${r.classes?.name ?? ""}: to‘lov 24 soat ichida kelmagani uchun ariza bekor qilindi. Istasangiz, qaytadan yozilishingiz mumkin.\n\n` +
      `Заявка отменена: оплата не поступила в течение 24 часов. Вы можете записаться снова.`, origin).catch(() => null);
  }
  return rows.length ? `입금 기한 지난 신청 ${rows.length}건 취소` : null;
}

/** 학생 화면에 보여 줄 내 신청 상태 (강의실·내 정보 공통) */
export type EnrollView = "none" | "applied" | "proof" | "free_wait" | "active";
export function enrollView(c: { status: string; created_at: string; kind: string | null } | null): EnrollView {
  if (!c) return "none";
  if (c.status === "active") return "active";
  if (c.kind === "free") return "free_wait";
  if (c.status === "proof") return "proof";
  if (c.status === "applied") return payOpen(c.created_at) ? "applied" : "none";
  return "none";
}
