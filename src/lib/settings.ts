import "server-only";
import { db } from "./db";

// 작은 설정 값 (표 settings, 0008). 표가 없으면 기본값.
export async function getSetting(key: string, fallback = ""): Promise<string> {
  const { data, error } = await db().from("settings").select("value").eq("key", key).maybeSingle();
  if (error || !data) return fallback;
  return data.value;
}
export async function setSetting(key: string, value: string) {
  await db().from("settings").upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: "key" });
}
// 자동 승인: 켜져 있으면 창고의 초안도 승인 없이 순서대로 올라감 (기본 켜짐)
export const autoApprove = async () => (await getSetting("auto_approve", "on")) === "on";
// 기출 원문 올리기: 국립국제교육원 허락을 받기 전까지 기본 꺼짐 (2026-12-09 리부트). [⚙️ 자동]에서 켤 수 있음.
export const pastOn = async () => (await getSetting("past_on", "off")) === "on";

// 같은 시간대가 하루에 두 번 돌지 않게 (예약 실행이 두 번 불려도 한 번만) — 타슈켄트 날짜 기준
export async function oncePerDay(slot: string, run: () => Promise<string[]>): Promise<string[]> {
  const today = new Date(Date.now() + 5 * 3600_000).toISOString().slice(0, 10);
  if ((await getSetting(`slot:${slot}`)) === today) return [`${slot}: 오늘 이미 실행함`];
  await setSetting(`slot:${slot}`, today);
  return run();
}
