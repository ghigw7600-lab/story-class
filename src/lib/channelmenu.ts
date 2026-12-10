import "server-only";
import { tgCall } from "./tg";
import { CHANNEL } from "./channel";
import { BOT_USERNAME } from "./env";
import { getSetting, setSetting } from "./settings";

// 채널 고정 메뉴 (2026-12-11 대표) — 채널에 처음 들어온 학생이 가장 먼저 보는 글
// 4가지: 📅 TOPIK 일정 · 📝 시험 접수(🇺🇿 topiktashkec.uz / 🇰🇷 topik.go.kr — 접수처가 다름) · 🧪 내 수준 테스트 · 📘 Story TOPIK 수업
// 채널 버튼은 url 만 가능(미니앱 버튼 X). 이미 올린 적 있으면 새로 올리지 않고 그 글을 고침.
// 우즈벡어 문구는 현지인 확인 필요.

const SITE = "https://class.storydesk.co.kr";
export const REG_UZ = "https://topiktashkec.uz";
export const REG_KR = "https://www.topik.go.kr";

export function menuText() {
  return [
    "📌 Story TOPIK — kanal menyusi",
    "",
    "📅 TOPIK jadvali — yaqin imtihonlar va ro‘yxatdan o‘tish sanalari",
    "📝 Imtihonga ro‘yxatdan o‘tish — qayerda topshirasiz?",
    "   🇺🇿 O‘zbekistonda: topiktashkec.uz",
    "   🇰🇷 Koreyada: topik.go.kr",
    "🧪 Darajangizni bilib oling — bepul 20 ta savol, 5 daqiqa",
    "📘 Story TOPIK darslari — har kuni 19:00 da yangi dars (Koreya vaqti)",
    "",
    "Kerakli tugmani bosing 👇",
  ].join("\n");
}

export function menuKeyboard() {
  const bot = BOT_USERNAME || "storykorean_bot";
  return {
    inline_keyboard: [
      [{ text: "📅 TOPIK jadvali", url: `https://t.me/${bot}?start=schedule` }],
      [{ text: "🇺🇿 O‘zbekistonda ro‘yxatdan o‘tish", url: REG_UZ }],
      [{ text: "🇰🇷 Koreyada ro‘yxatdan o‘tish", url: REG_KR }],
      [{ text: "🧪 Darajamni bilish (bepul test)", url: `${SITE}/uz/level` }],
      [{ text: "📘 Story TOPIK darslari", url: `${SITE}/uz` }],
    ],
  };
}

type TgRes = { ok: boolean; description?: string; result?: { message_id?: number } };

/** 채널에 메뉴 글 올리고 고정 (이미 있으면 내용만 고침) */
export async function postChannelMenu(): Promise<{ ok: boolean; msg: string }> {
  const old = Number(await getSetting("channel_menu_msg", "0"));
  const body = { chat_id: CHANNEL, text: menuText(), reply_markup: menuKeyboard(), link_preview_options: { is_disabled: true } };
  if (old) {
    const r = (await tgCall("editMessageText", { ...body, message_id: old })) as TgRes;
    if (r.ok || /not modified/i.test(r.description ?? "")) {
      await tgCall("pinChatMessage", { chat_id: CHANNEL, message_id: old, disable_notification: true });
      return { ok: true, msg: "채널 메뉴 글을 새 내용으로 고쳤어요 (고정 유지)" };
    }
    // 글이 지워졌으면 새로 올림
  }
  const r = (await tgCall("sendMessage", body)) as TgRes;
  const id = r.result?.message_id;
  if (!r.ok || !id) return { ok: false, msg: `올리기 실패: ${r.description ?? "알 수 없음"}` };
  await setSetting("channel_menu_msg", String(id));
  const p = (await tgCall("pinChatMessage", { chat_id: CHANNEL, message_id: id, disable_notification: true })) as TgRes;
  return { ok: true, msg: p.ok ? "채널에 메뉴 글을 올리고 고정했어요" : `올렸는데 고정은 못 했어요 (${p.description}) — 채널에서 직접 고정해 주세요` };
}
