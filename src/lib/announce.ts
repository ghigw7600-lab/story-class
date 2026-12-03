import "server-only";
import { ImageResponse } from "next/og";
import { BOT_USERNAME } from "./env";
import { CHANNEL, SIGN } from "./channel";
import { CONSULT_BOT } from "./news";
import { NAVY, RED, BLUE, SKY, div, font, sendPhoto, type TgRes } from "./cards";
import { tgCall } from "./tg";

// 📣 공지 (2026-11-30, 대표): 대표가 관리 화면에서 그림 카드 + 글 + 버튼 + 고정을 한 번에.
// 첫 공지 = 12월 무료 온라인반(한국 문화·실전 한국어 — 12-03 문구 수정, TOPIK 준비반 아님) "TEZ ORADA" (신청일 미정 → 대기 명단 ?start=wait)

export type AnnBtn = "wait" | "classes" | "consult" | "reg" | "none";
export const BTN_TEXT: Record<AnnBtn, string> = {
  wait: "🔔 Navbatga yozilish (bepul)", classes: "🎓 Onlayn darslar", consult: "🎓 Bepul konsultatsiya", reg: "📝 Ro‘yxatdan o‘tish yordami", none: "",
};

export const DRAFT = {
  badge: "BEPUL",
  title: "Onlayn\nkoreys tili\ndarslari",
  sub: "Zoom orqali · Koreya madaniyati va jonli til",
  text: `🎁 STORY Korean’dan maxsus taklif: BEPUL onlayn koreys tili darslari!

Koreyada o‘qish, ishlash yoki yashashni rejalashtiryapsizmi? Unda faqat darslikdagi til yetmaydi — koreyslar hayotda qanday gaplashishini bilish kerak.

✅ Zoom orqali jonli darslar
✅ Darslikda yo‘q, lekin hayotda eng kerakli iboralar
✅ Koreya madaniyati, odob-axloq va koreyscha fikrlash
✅ Darsda koreys jamoamiz a’zosi ham qatnashadi — koreys bilan bevosita gaplashasiz

👤 Kimlar uchun?
TOPIK 2-daraja va undan yuqori (koreyscha oddiy gaplarni tushunadiganlar)

ℹ️ Bu TOPIK tayyorgarlik guruhi emas.

📅 Qabul sanasi tez orada e’lon qilinadi. Joylar cheklangan.
Birinchilardan bo‘lib bilish uchun hoziroq navbatga yoziling 👇`,
};

export async function renderAnnounce(a: { badge: string; title: string; sub: string }): Promise<ArrayBuffer> {
  const lines = a.title.split("\n").filter(Boolean);
  const all = [a.badge, a.sub, ...lines, "STORY Korean", "TOPIK Online", CHANNEL, "by STORY CONSULTING"].join("");
  const [bold, black] = await Promise.all([font(all, 700), font(all, 900)]);
  const tree = div({ width: 1080, height: 1080, flexDirection: "column", padding: "72px 80px", background: `linear-gradient(145deg, #2c2c7c 0%, ${NAVY} 50%, #121238 100%)`, fontFamily: "NotoKR", color: "#fff" },
    div({ justifyContent: "space-between", alignItems: "center" },
      div({ alignItems: "center", gap: 16, fontSize: 36, fontWeight: 900 },
        div({ width: 16, height: 16, borderRadius: 8, background: RED }), div({ width: 16, height: 16, borderRadius: 8, background: BLUE, marginLeft: -8 }), "STORY Korean"),
      div({ fontSize: 26, fontWeight: 700, color: SKY }, "TOPIK Online")),
    div({ flexGrow: 1, flexDirection: "column", justifyContent: "center" },
      div({ alignSelf: "flex-start", fontSize: 40, fontWeight: 900, padding: "12px 30px", borderRadius: 50, background: RED, marginBottom: 40, letterSpacing: 4 }, a.badge),
      ...lines.map((l) => div({ fontSize: lines.length > 2 ? 84 : 104, fontWeight: 900, lineHeight: 1.12 }, l)),
      div({ fontSize: 38, fontWeight: 700, color: SKY, marginTop: 40 }, a.sub)),
    div({ justifyContent: "space-between", alignItems: "center", fontSize: 30, fontWeight: 700 },
      div({}, CHANNEL), div({ color: "#aab4e6" }, "by STORY CONSULTING")),
  );
  return new ImageResponse(tree, { width: 1080, height: 1080, fonts: [{ name: "NotoKR", data: bold, weight: 700 }, { name: "NotoKR", data: black, weight: 900 }] }).arrayBuffer();
}

function keyboard(btn: AnnBtn) {
  if (btn === "none") return null;
  if (btn === "consult") return { inline_keyboard: [[{ text: BTN_TEXT.consult, url: `https://t.me/${CONSULT_BOT}?start=storytopik` }]] };
  if (!BOT_USERNAME) return null;
  return { inline_keyboard: [[{ text: BTN_TEXT[btn], url: `https://t.me/${BOT_USERNAME}?start=${btn}` }]] };
}

// 그림이 있으면: 글이 1024자 이하 → 그림+글 한 개 / 넘으면 그림 다음 글(버튼은 글에). 고정은 버튼 달린 글.
export async function postAnnounce(o: { text: string; btn: AnnBtn; pin: boolean; image: boolean; badge: string; title: string; sub: string }): Promise<string> {
  const text = o.text.trim() + SIGN;
  const kb = keyboard(o.btn);
  let r: TgRes;
  if (o.image && text.length <= 1024) {
    r = await sendPhoto(await renderAnnounce(o), text, kb);
  } else {
    if (o.image) { const p = await sendPhoto(await renderAnnounce(o), "", null); if (!p.ok) return `그림 실패: ${p.description}`; }
    r = (await tgCall("sendMessage", { chat_id: CHANNEL, text: text.slice(0, 4096), link_preview_options: { is_disabled: true }, ...(kb ? { reply_markup: kb } : {}) })) as TgRes;
  }
  if (!r.ok) return `공지 실패: ${r.description}`;
  if (o.pin && r.result?.message_id) {
    const p = (await tgCall("pinChatMessage", { chat_id: CHANNEL, message_id: r.result.message_id, disable_notification: false })) as TgRes;
    if (!p.ok) return `공지는 올렸는데 고정은 못 했어요 (${p.description}) — 채널에서 직접 고정해 주세요`;
  }
  return o.pin ? "공지를 올리고 고정했어요" : "공지를 올렸어요";
}
