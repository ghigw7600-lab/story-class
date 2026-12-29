import "server-only";
import plan from "../../content/consulting.json";
import { logEvent } from "./db";
import { tgCall } from "./tg";
import { CONSULT_BOT, NEWS_MIRRORS } from "./news";
import { getSetting, setSetting } from "./settings";
import { mgrNotify } from "./manager";

// 유학원 채널(STORY CONSULTING) 전용 글 — content/consulting.json 에 날짜를 정해 두면 그날 한국 시각 16시 이후 첫 예약 실행에서 한 번 올림.
// 2일 넘게 지난 글은 올리지 않음(마감일이 지난 안내가 나가지 않게). 올린 표시 = settings consult:<slug>
export async function postConsulting(now = Date.now()): Promise<string | null> {
  const chat = NEWS_MIRRORS.find((m) => m.only === "consult")?.chat;
  if (!chat) return null;
  for (const p of plan.posts) {
    const from = Date.parse(`${p.date}T07:00:00Z`);
    if (now < from || now >= from + 2 * 86400_000) continue;
    const key = `consult:${p.slug}`;
    if (await getSetting(key)) continue;
    await setSetting(key, "sending"); // 예약 실행이 겹쳐도 두 번 안 올라가게 먼저 표시
    const botUrl = `https://t.me/${CONSULT_BOT}?start=channel`;
    const r = (await tgCall("sendMessage", {
      chat_id: chat,
      text: `${p.title_uz}\n\n${p.body_uz}\n\n🎓 STORY CONSULTING — ${chat}`,
      link_preview_options: { is_disabled: true },
      reply_markup: { inline_keyboard: [
        ...(p.url === botUrl ? [] : [[{ text: "📖 Batafsil · 원문", url: p.url }]]),
        [{ text: "🎓 STORY CONSULTING · bepul konsultatsiya", url: botUrl }],
      ] },
    })) as { ok: boolean; description?: string };
    await setSetting(key, r.ok ? p.date : ""); // 실패하면 표시를 지워 다음 실행에서 다시
    await logEvent(null, "news", key, r.ok ? "컨설팅 글 올림" : `컨설팅 글 실패: ${r.description}`);
    await mgrNotify(r.ok ? `🎓 컨설팅 채널에 글을 올렸어요: ${p.title_ko}` : `⚠️ 컨설팅 글 올리기 실패: ${p.title_ko}\n${r.description ?? ""}`);
    return r.ok ? `컨설팅 글: ${p.slug}` : `컨설팅 글 실패: ${p.slug}`; // 한 번에 하나만
  }
  return null;
}
