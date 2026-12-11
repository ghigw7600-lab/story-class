import "server-only";
import { saveVoice, sendScript } from "./listening";
import { db, logEvent } from "./db";
import { tgCall } from "./tg";
import { notifyOwners } from "./notify";
import { setSetting } from "./settings";
import { isOwnerId } from "./env";
import { CHANNEL } from "./channel";
import { CONSULT_BOT } from "./news";
import { EXAM_COLS, uzDate, tashkentToday, type ExamEvent } from "./exams";
import { askReply, directContact } from "./questions";
import { isActiveStudent } from "./daily";
import { CAMPAIGNS, campaignCard, cancelCampaign, runCampaigns, startCampaign } from "./reelcamp";

// @storykorean_bot 대화 흐름 (2026-11-23) — 경쟁 채널(@KOREAN_TOPIK_CHANNEL 도서관 봇) 방식:
//  /start → 채널 구독 확인(안 했으면 [가입]·[확인] 버튼) → 아래 메뉴
//  메뉴: 자료(도서관) · 접수 도우미 · 시험 일정 · 온라인 수업 · 상담
// 말: 학생 = 우즈벡어 / 대표·한국어 사용자 = 한국어. 대표는 /uz(학생 화면 보기) · /ko(한국어로 돌아가기).
// 대표는 봇에게 파일을 보내면(캡션에 #tests 등) 도서관에 저장됨.
// 우즈벡어 문구는 현지인 확인 필요.

type L = "uz" | "ko";

export const CATS: Record<L, Record<string, string>> = {
  uz: { tests: "📝 TOPIK testlar", writing: "✍️ 쓰기 — yozish", words: "📚 So‘z va grammatika", guide: "🧭 Qo‘llanmalar" },
  ko: { tests: "📝 TOPIK 기출·모의", writing: "✍️ 쓰기", words: "📚 단어·문법", guide: "🧭 안내서" },
};
export const CAT_KO: Record<string, string> = { tests: "TOPIK 기출·모의", writing: "쓰기", words: "단어·문법", guide: "안내서" };

const KR_DATE = (d: string) => { const [, m, day] = d.split("-").map(Number); return `${m}월 ${day}일`; };

const T = {
  uz: {
    askQ: "❓ Savol berish", room: "📘 Dars xonasi",
    materials: "📚 Materiallar", reg: "📝 Ro‘yxatdan o‘tish yordami", schedule: "📅 TOPIK jadvali", classes: "🎓 Onlayn darslar", consult: "💬 Konsultatsiya",
    gate: "Assalomu alaykum! 🇰🇷 Story TOPIK botiga xush kelibsiz.\n\nBotdan to‘liq foydalanish uchun avval kanalimizga a’zo bo‘ling, keyin [✅ Tasdiqlash] tugmasini bosing 👇",
    confirm: "✅ Tasdiqlash", subOk: "✅ Rahmat! A’zolik tasdiqlandi", subNo: "❗ Avval kanalga a’zo bo‘ling",
    hello: "Xush kelibsiz! 🎉 Kerakli bo‘limni tanlang 👇\n\n📘 Dars xonasi — har kungi darslar va o‘quvchi sahifasi\n❓ Savol berish — guruh yoki direktor bilan bog‘lanish\n📚 Materiallar — TOPIK testlar, yozish, so‘zlar\n📝 Ro‘yxatdan o‘tish yordami — TOPIK’ga qanday yozilish\n📅 TOPIK jadvali — imtihon sanalari\n🎓 Onlayn darslar — Story TOPIK kursi\n💬 Konsultatsiya — Koreyada o‘qish bo‘yicha",
    pick: "Kerakli bo‘limni tanlang 👇",
    catsTitle: "📚 Materiallar — bo‘limni tanlang 👇", catsEmpty: "📚 Materiallar tez orada qo‘shiladi. Kanalimizni kuzatib boring!",
    back: "⬅️ Orqaga", notFound: "Bu material topilmadi 🙁", open: "🔗 Ochish",
    regTitle: "📝 TOPIK’ga ro‘yxatdan o‘tish — 4 qadam\n\n" +
      "1️⃣ topiktashkec.uz saytida shaxsiy kabinet oching.\nFaqat belgilangan muddatda ochiladi. Har bir kishi faqat 1 ta ID ochishi mumkin.\n\n" +
      "2️⃣ Onlayn ariza kuni kabinetga kiring va darajani (TOPIK I yoki II) hamda shaharni tanlang.\n⚠️ Ariza kuni yangi kabinet ochib bo‘lmaydi. Joylar juda tez to‘ladi — oldindan tayyor turing!\n\n" +
      "3️⃣ Arizani chop eting.\n\n" +
      "4️⃣ Belgilangan muddatda Koreya Ta’lim markaziga boring: ariza va pasport nusxasi bilan to‘lovni qiling, imtihon raqamini oling. (Muddat hududga qarab farq qilishi mumkin.)",
    regAsk: "Savolingiz bormi? Bizga yozing — tez javob beramiz 👇", ask: "💬 Savol berish",
    next: "📅 Keyingi imtihon", official: "✅ rasmiy", guess: "⏳ taxminiy", regWhen: "🗓 Ro‘yxatdan o‘tish",
    regSoon: "🗓 Ro‘yxatdan o‘tish sanasi e’lon qilinishi bilan kanalda xabar beramiz.",
    schTitle: "📅 O‘zbekistonda TOPIK imtihonlari", result: "natija", schGuess: "⏳ — taxminiy sana. Rasmiy e’lon chiqishi bilan yangilaymiz.",
    schEmpty: "📅 Yaqin imtihon sanalari hali e’lon qilinmagan. Kanalimizni kuzatib boring!",
    classesText: "🎓 Story TOPIK — koreys tili markazidagi 2-darajadan TOPIK II 3-darajagacha.\n\n🕖 Har kuni 19:00 (Koreya vaqti): 15 daqiqalik dars + 10 ta savol + 5 ta so‘z\n💳 Standard ₩99,000 · Premium ₩180,000 (oyiga)\n\nBatafsil ma’lumot va yozilish 👇", classesBtn: "📘 Batafsil va yozilish", levelBtn: "🧪 Darajamni bilish (bepul)", applyBtn: "📝 Kursga yozilish",
    closedText: "🎓 Hozircha qabul yopiq.\n\nBirinchi BEPUL guruhimiz — Koreyadagi hayot, madaniyat va jonli koreys tili (TOPIK 2-daraja va undan yuqori). Navbatga yoziling — qabul ochilganda birinchi bo‘lib xabar beramiz 👇",
    qLevel: "1/2 · TOPIK darajangiz qanday?", lvNone: "Yo‘q", lv4: "4+",
    qWant: "2/2 · Sizga qaysi dars kerak?", wCulture: "🇰🇷 Koreyada hayot · madaniyat · jonli til", wTopik: "📝 TOPIK tayyorgarlik", wBoth: "Ikkalasi ham",
    consultText: "💬 Koreyada o‘qish (til kursi D-4, bakalavr D-2, magistratura) bo‘yicha bepul konsultatsiya — STORY CONSULTING 👇",
    waitOk: "🔔 Navbatga yozildingiz! Yangi guruhga qabul ochilganda birinchi bo‘lib shu botda xabar beramiz.\n\nShu orada kanalimizdagi bepul mashqlarni qiling 💪",
    waitTopik: "\n\n📚 TOPIK uchun hozirdan botdagi Materiallar bo‘limidan foydalaning!",
    date: uzDate,
  },
  ko: {
    askQ: "❓ 질문하기", room: "📘 강의실",
    materials: "📚 자료실", reg: "📝 접수 도우미", schedule: "📅 시험 일정", classes: "🎓 온라인 수업", consult: "💬 유학 상담",
    gate: "안녕하세요! 🇰🇷 Story TOPIK 봇이에요.\n\n봇을 쓰려면 먼저 채널에 가입한 뒤 [✅ 확인] 버튼을 눌러 주세요 👇",
    confirm: "✅ 확인", subOk: "✅ 채널 가입이 확인됐어요", subNo: "❗ 먼저 채널에 가입해 주세요",
    hello: "환영해요! 🎉 메뉴를 골라 주세요 👇\n\n📘 강의실 — 매일 수업 · 내 학습 화면\n❓ 질문하기 — 반 그룹방 · 원장 1:1\n📚 자료실 — TOPIK 기출·쓰기·단어 자료\n📝 접수 도우미 — TOPIK 접수 방법\n📅 시험 일정 — 시험 날짜\n🎓 온라인 수업 — Story TOPIK 과정\n💬 유학 상담 — STORY CONSULTING 연결",
    pick: "메뉴를 골라 주세요 👇",
    catsTitle: "📚 자료실 — 분류를 골라 주세요 👇", catsEmpty: "📚 아직 자료가 없어요. 봇에게 파일을 보내면서 캡션에 #tests 같은 분류를 쓰면 저장돼요.",
    back: "⬅️ 뒤로", notFound: "자료를 찾지 못했어요 🙁", open: "🔗 열기",
    regTitle: "📝 TOPIK 접수 방법 — 4단계 (학생에게는 우즈벡어로 보여요)\n\n" +
      "1️⃣ topiktashkec.uz에서 개인 캐비닛(계정)을 만들어요.\n정해진 기간에만 열려요. 한 사람당 ID 1개만 가능해요.\n\n" +
      "2️⃣ 온라인 신청일에 캐비닛에 들어가 급수(TOPIK I·II)와 도시를 골라요.\n⚠️ 신청일에는 새 캐비닛을 만들 수 없어요. 자리가 아주 빨리 차니 미리 준비해요!\n\n" +
      "3️⃣ 신청서를 출력해요.\n\n" +
      "4️⃣ 정해진 기간에 한국교육원에 가서 신청서·여권 사본으로 응시료를 내고 수험번호를 받아요. (기간은 지역마다 다를 수 있어요.)",
    regAsk: "궁금한 점은 상담으로 물어보세요 👇", ask: "💬 질문하기",
    next: "📅 다음 시험", official: "✅ 공식", guess: "⏳ 예상", regWhen: "🗓 접수",
    regSoon: "🗓 접수 날짜는 공지가 나오면 채널에 알려요.",
    schTitle: "📅 우즈베키스탄 TOPIK 시험 일정", result: "성적 발표", schGuess: "⏳ — 예상 날짜예요. 공식 공지가 나오면 바뀌어요.",
    schEmpty: "📅 가까운 시험 날짜가 아직 없어요. 관리 화면 [📅 시험]에서 넣어 주세요.",
    classesText: "🎓 Story TOPIK — 어학당 2급 → TOPIK II 3급 과정\n\n🕖 매일 저녁 7시(한국 시간): 강의 15분 + 문제 10개 + 단어 5개\n💳 Standard ₩99,000 · Premium ₩180,000 (월)\n\n자세히 보고 신청하기 👇", classesBtn: "📘 자세히 보기", levelBtn: "🧪 내 수준 테스트 (무료)", applyBtn: "📝 수강 신청",
    closedText: "🎓 지금은 신청 받는 반이 없어요. (학생에게는 대기 명단 안내 + 질문 2개가 나가요)\n\n첫 무료반 — 한국 생활·문화·실전 한국어 (TOPIK 2급 이상). 대기 명단에 올리면 신청이 열릴 때 먼저 알려요 👇",
    qLevel: "1/2 · TOPIK 급수는?", lvNone: "없음", lv4: "4급+",
    qWant: "2/2 · 어떤 수업을 원해요?", wCulture: "🇰🇷 한국 생활·문화·실전 한국어", wTopik: "📝 TOPIK 준비", wBoth: "둘 다",
    consultText: "💬 한국 유학(어학연수 D-4·학사 D-2·석사) 무료 상담 — STORY CONSULTING 👇",
    waitOk: "🔔 대기 명단에 넣었어요. 새 반 신청이 열리면 이 봇으로 먼저 알려 드려요.",
    waitTopik: "\n\n📚 TOPIK은 지금 봇 자료실을 먼저 써 보세요!",
    date: KR_DATE,
  },
};
type Tx = typeof T.uz;

const channelUrl = () => `https://t.me/${CHANNEL.replace(/^@/, "")}`;
const SITE_URL = "https://class.storydesk.co.kr";
const menuKeyboard = (t: Tx, origin = "") => ({
  keyboard: [[{ text: t.room, web_app: { url: `${origin || SITE_URL}/app?to=/class` } }], [{ text: t.askQ }, { text: t.materials }], [{ text: t.reg }, { text: t.schedule }], [{ text: t.classes }, { text: t.consult }]],
  resize_keyboard: true, is_persistent: true,
});
// 메뉴 버튼은 어느 말로 눌러도 알아듣게
const isBtn = (text: string, key: "askQ" | "materials" | "reg" | "schedule" | "classes" | "consult") => text === T.uz[key] || text === T.ko[key];

type From = { id: number; first_name?: string; username?: string; language_code?: string };
type FileRef = { file_id: string; file_name?: string; title?: string };
export type Msg = {
  chat: { id: number; type: string }; from?: From; text?: string; caption?: string;
  document?: FileRef; audio?: FileRef; video?: FileRef; photo?: FileRef[]; voice?: FileRef;
  forward_origin?: { type: string; chat?: { id: number; title?: string; username?: string } };
};
export type Cb = { id: string; from: From; data?: string; message?: { message_id?: number; chat: { id: number } } };

// ───────── 어떤 말로 보여 줄지 ─────────
// 대표: 기본 한국어, /uz 하면 학생 화면(우즈벡어) — bot_users.lang 에 'view:uz' 로 기억
async function langOf(from: From): Promise<L> {
  if (isOwnerId(from.id)) {
    const { data } = await db().from("bot_users").select("lang").eq("tg_id", from.id).maybeSingle();
    return data?.lang === "view:uz" ? "uz" : "ko";
  }
  return from.language_code?.startsWith("ko") ? "ko" : "uz";
}

// ───────── 구독 확인 ─────────
async function isSubscribed(uid: number): Promise<boolean> {
  const r = (await tgCall("getChatMember", { chat_id: CHANNEL, user_id: uid })) as { ok: boolean; result?: { status: string; is_member?: boolean } };
  if (!r.ok || !r.result) return true; // 봇이 채널을 못 읽으면(권한 문제) 막지 않음
  const st = r.result.status;
  return st === "creator" || st === "administrator" || st === "member" || (st === "restricted" && !!r.result.is_member);
}

async function remember(from: From, patch: Record<string, unknown>) {
  await db().from("bot_users").upsert({
    tg_id: from.id, first_name: from.first_name ?? null, username: from.username ?? null,
    ...(isOwnerId(from.id) ? {} : { lang: from.language_code ?? null }), // 대표의 보기 설정은 덮어쓰지 않음
    last_seen: new Date().toISOString(), ...patch,
  }, { onConflict: "tg_id" });
}

async function askToSubscribe(chatId: number, t: Tx) {
  await tgCall("sendMessage", {
    chat_id: chatId, text: t.gate,
    reply_markup: { inline_keyboard: [[{ text: "📢 TOPIK | Koreys Tilli 🇰🇷", url: channelUrl() }], [{ text: t.confirm, callback_data: "sub" }]] },
  });
}

async function sendMenu(chatId: number, t: Tx, hello = true, ownerTip = "", origin = "") {
  await tgCall("sendMessage", { chat_id: chatId, text: (hello ? t.hello : t.pick) + ownerTip, reply_markup: menuKeyboard(t, origin) });
}

// ───────── 각 메뉴 ─────────
async function sendCategories(chatId: number, l: L) {
  const t = T[l];
  const { data } = await db().from("library_items").select("category").eq("active", true);
  const count: Record<string, number> = {};
  (data ?? []).forEach((r) => (count[r.category] = (count[r.category] ?? 0) + 1));
  const rows = Object.entries(CATS[l]).filter(([k]) => count[k]).map(([k, label]) => [{ text: `${label} (${count[k]})`, callback_data: `cat:${k}` }]);
  await tgCall("sendMessage", {
    chat_id: chatId, text: rows.length ? t.catsTitle : t.catsEmpty,
    reply_markup: rows.length ? { inline_keyboard: rows } : undefined,
  });
}

// 분류 안 자료: 최신 순 20개씩 (채널 글이 매일 쌓이므로 '더 보기'로 넘김, 2026-12-03)
const PAGE = 20;
async function sendCategory(chatId: number, cat: string, l: L, offset = 0) {
  const { data, count } = await db().from("library_items").select("id,title", { count: "exact" }).eq("category", cat).eq("active", true)
    .order("sort").order("created_at", { ascending: false }).order("id", { ascending: false }).range(offset, offset + PAGE - 1);
  const rows = (data ?? []).map((it) => [{ text: it.title.slice(0, 60), callback_data: `item:${it.id}` }]);
  const nav = [
    ...(offset > 0 ? [{ text: l === "uz" ? "⬅️ Oldingi" : "⬅️ 이전", callback_data: `cat:${cat}:${Math.max(0, offset - PAGE)}` }] : []),
    ...((count ?? 0) > offset + PAGE ? [{ text: l === "uz" ? "Yana ➡️" : "더 보기 ➡️", callback_data: `cat:${cat}:${offset + PAGE}` }] : []),
  ];
  await tgCall("sendMessage", {
    chat_id: chatId, text: `${CATS[l][cat] ?? "📚"} · ${offset + 1}–${offset + rows.length} / ${count ?? rows.length} 👇`,
    reply_markup: { inline_keyboard: [...rows, ...(nav.length ? [nav] : []), [{ text: T[l].back, callback_data: "cats" }]] },
  });
}

async function sendItem(chatId: number, id: number, l: L) {
  const t = T[l];
  const { data: it } = await db().from("library_items").select("id,title,description,file_id,file_type,url").eq("id", id).eq("active", true).maybeSingle();
  if (!it) { await tgCall("sendMessage", { chat_id: chatId, text: t.notFound }); return; }
  const caption = `${it.title}${it.description ? `\n\n${it.description}` : ""}\n\n📌 Manba: ${CHANNEL}`.slice(0, 1024); // 자료 캡션은 퍼질 때를 위해 우즈벡어 고정
  if (it.file_type === "link") {
    await tgCall("sendMessage", { chat_id: chatId, text: caption, reply_markup: { inline_keyboard: [[{ text: t.open, url: it.url }]] } });
  } else {
    const method = { document: "sendDocument", audio: "sendAudio", video: "sendVideo", photo: "sendPhoto" }[it.file_type as "document"];
    await tgCall(method, { chat_id: chatId, [it.file_type]: it.file_id, caption });
  }
  await db().rpc("library_hit", { item_id: it.id });
}

async function nextExams(): Promise<ExamEvent[]> {
  const { data } = await db().from("exam_events").select(EXAM_COLS).eq("active", true).gte("exam_date", tashkentToday()).order("exam_date").limit(8);
  return (data ?? []) as ExamEvent[];
}

async function sendRegGuide(chatId: number, l: L) {
  const t = T[l];
  const next = (await nextExams())[0];
  let nextLine = "";
  if (next) {
    const reg = next.confirmed && next.reg_start ? `\n${t.regWhen}: ${t.date(next.reg_start)}${next.reg_end ? ` — ${t.date(next.reg_end)}` : ""}` : `\n${t.regSoon}`;
    nextLine = `\n\n${t.next}: ${next.name} — ${t.date(next.exam_date)} (${next.confirmed ? t.official : t.guess})${reg}`;
  }
  await tgCall("sendMessage", {
    chat_id: chatId, text: `${t.regTitle}${nextLine}\n\n${t.regAsk}`,
    link_preview_options: { is_disabled: true },
    reply_markup: { inline_keyboard: [[{ text: "🌐 topiktashkec.uz", url: "https://topiktashkec.uz" }], [{ text: t.ask, url: `https://t.me/${CONSULT_BOT}?start=topik` }]] },
  });
}

async function sendSchedule(chatId: number, l: L) {
  const t = T[l];
  const list = await nextExams();
  const text = list.length
    ? `${t.schTitle}\n\n` + list.map((e) => `${e.confirmed ? "✅" : "⏳"} ${e.name} — ${t.date(e.exam_date)}${e.result_date ? ` · ${t.result} ${t.date(e.result_date)}` : ""}`).join("\n") +
      (list.some((e) => !e.confirmed) ? `\n\n${t.schGuess}` : "")
    : t.schEmpty;
  await tgCall("sendMessage", { chat_id: chatId, text, reply_markup: { inline_keyboard: [[{ text: t.reg, callback_data: "reg" }]] } });
}

// ───────── 채널 글 버튼으로 들어온 경우 (/start 뒤 값) ─────────
//  lib = 자료실 분류 · lib_<번호> = 자료 바로 받기 · wait = 수업 대기 명단 · classes = 수업 보기 · reg = 접수 도우미
async function handleSource(chatId: number, from: From, source: string | null, l: L, origin: string) {
  const t = T[l];
  if (!source) return;
  if (source === "reg") return sendRegGuide(chatId, l);
  if (source === "lib") return sendCategories(chatId, l);
  if (source.startsWith("lib_")) return sendItem(chatId, Number(source.slice(4)), l);
  if (source === "classes") return sendClasses(chatId, from, l, origin);
  if (source === "wait") return startWait(chatId, from, l);
  if (source === "schedule") return sendSchedule(chatId, l);
  // 채널 메뉴 → 수준 테스트 결과 (lv_0 ~ lv_4) — 관심 학생으로 기록 + 원장 알림 (2026-12-11)
  const lv = source.match(/^lv_([0-4])$/);
  if (lv) return levelResult(chatId, from, Number(lv[1]), l, origin);
  // 반 그룹의 [▶️ Darsni boshlash] → 1:1방에서 미니앱 버튼 (그룹엔 미니앱 버튼을 못 닮)
  if (source.startsWith("lesson_")) {
    const id = Number(source.slice(7));
    if (id) await tgCall("sendMessage", { chat_id: chatId, text: l === "ko" ? "📘 오늘 수업 👇" : "📘 Bugungi dars 👇", reply_markup: { inline_keyboard: [[{ text: "▶️ Darsni boshlash", web_app: { url: `${origin}/app?to=/lesson/${id}` } }]] } });
  }
}

// ───────── 🧪 수준 테스트 결과 ─────────
const LV_UZ = ["1-darajaga tayyorgarlik", "TOPIK 1-daraja", "TOPIK 2-daraja", "TOPIK 3-daraja", "TOPIK 4-daraja va undan yuqori"];
const LV_KO = ["1급 준비 단계", "TOPIK 1급", "TOPIK 2급", "TOPIK 3급", "TOPIK 4급 이상"];
async function levelResult(chatId: number, from: From, n: number, l: L, origin: string) {
  const { data } = await db().from("bot_users").select("waitlist_at").eq("tg_id", from.id).maybeSingle();
  await db().from("bot_users").update({ topik_level: String(n), ...(data?.waitlist_at ? {} : { waitlist_at: new Date().toISOString(), lead_stage: "new" }) }).eq("tg_id", from.id);
  await logEvent(from.id, "bot", "level", LV_KO[n]);
  await notifyOwners(`🧪 수준 테스트 결과: ${from.first_name ?? ""}${from.username ? ` @${from.username}` : ""} → ${LV_KO[n]}
관심 학생 목록에 올렸어요.`);
  const fit = n === 2 || n === 3;
  const text = l === "ko"
    ? `🧪 테스트 결과: ${LV_KO[n]}

${fit ? "Story TOPIK 과정(2급 → 3급)에 잘 맞는 수준이에요." : n < 2 ? "기초를 다진 뒤 Story TOPIK 과정으로 이어 가면 좋아요." : "쓰기·고급 읽기 위주로 준비하면 좋아요."}
원장님이 곧 연락드려요. 궁금한 건 바로 물어보세요 👇`
    : `🧪 Natijangiz: ${LV_UZ[n]}

${fit ? "Story TOPIK dasturi (2-darajadan 3-darajagacha) aynan siz uchun." : n < 2 ? "Avval asoslarni mustahkamlab, keyin Story TOPIK dasturiga o‘tsangiz bo‘ladi." : "Yozish va murakkab o‘qishga e’tibor bering."}
Direktor tez orada siz bilan bog‘lanadi. Savolingiz bo‘lsa, hoziroq yozing 👇`;
  const dm = await directContact();
  const base = origin || SITE_URL;
  await tgCall("sendMessage", { chat_id: chatId, text, reply_markup: { inline_keyboard: [
    [{ text: l === "ko" ? "📘 Story TOPIK 과정 보기" : "📘 Story TOPIK dasturi", web_app: { url: l === "ko" ? `${base}/?home=1` : `${base}/uz?home=1` } }],
    ...(dm ? [[{ text: l === "ko" ? "👤 원장님께 바로 묻기" : "👤 Direktorga yozish", url: `https://t.me/${dm}` }]] : []),
  ] } });
}

// ───────── 🎓 수업: 신청 받는 반이 있으면 미니앱, 없으면 대기 명단 (2026-12-03) ─────────
async function hasOpenClass(): Promise<boolean> {
  const today = tashkentToday();
  const { data } = await db().from("classes").select("enroll_end").eq("status", "open");
  return (data ?? []).some((c) => !c.enroll_end || c.enroll_end >= today);
}
async function sendClasses(chatId: number, from: From, l: L, origin: string) {
  const t = T[l];
  // 수강 중인 학생(과 원장 미리보기)은 바로 강의실 (2026-12-10)
  if (isOwnerId(from.id) || (await isActiveStudent(from.id))) {
    await tgCall("sendMessage", { chat_id: chatId, text: l === "ko" ? "📘 강의실 — 오늘 수업 · 복습 · 내 정보 👇" : "📘 Dars xonasi — bugungi dars, takrorlash va profil 👇", reply_markup: { inline_keyboard: [[{ text: l === "ko" ? "📘 강의실 열기" : "📘 Dars xonasini ochish", web_app: { url: `${origin}/app?to=/class` } }]] } });
    return;
  }
  const base = origin || SITE_URL;
  const site = l === "ko" ? `${base}/?home=1` : `${base}/uz?home=1`;
  const level = l === "ko" ? `${base}/level` : `${base}/uz/level`;
  const open = await hasOpenClass();
  await tgCall("sendMessage", { chat_id: chatId, text: t.classesText, link_preview_options: { is_disabled: true }, reply_markup: { inline_keyboard: [
    [{ text: t.classesBtn, web_app: { url: site } }],
    [{ text: t.levelBtn, web_app: { url: level } }],
    open ? [{ text: t.applyBtn, web_app: { url: `${base}/app?to=/home` } }] : [{ text: "🔔 Navbatga yozilish (bepul)", callback_data: "wait" }],
  ] } });
}

// ───────── 대기 명단: 등록 → 급수 → 원하는 수업 (버튼 두 번) → 대표 알림 ─────────
async function startWait(chatId: number, from: From, l: L) {
  const t = T[l];
  const { data } = await db().from("bot_users").select("waitlist_at,topik_level,want").eq("tg_id", from.id).maybeSingle();
  if (!data?.waitlist_at) {
    await db().from("bot_users").update({ waitlist_at: new Date().toISOString(), lead_stage: "new" }).eq("tg_id", from.id);
    await logEvent(from.id, "bot", "waitlist", "대기 명단");
  }
  if (data?.topik_level && data?.want) { await tgCall("sendMessage", { chat_id: chatId, text: t.waitOk }); return; }
  await tgCall("sendMessage", {
    chat_id: chatId, text: t.qLevel,
    reply_markup: { inline_keyboard: [[{ text: t.lvNone, callback_data: "lv:0" }, { text: "1", callback_data: "lv:1" }, { text: "2", callback_data: "lv:2" }, { text: "3", callback_data: "lv:3" }, { text: t.lv4, callback_data: "lv:4" }]] },
  });
}
async function answerWait(chatId: number, from: From, data: string, l: L) {
  const t = T[l];
  if (data.startsWith("lv:")) {
    const lv = data.slice(3);
    if (!["0", "1", "2", "3", "4"].includes(lv)) return;
    await db().from("bot_users").update({ topik_level: lv }).eq("tg_id", from.id);
    await tgCall("sendMessage", {
      chat_id: chatId, text: t.qWant,
      reply_markup: { inline_keyboard: [[{ text: t.wCulture, callback_data: "want:culture" }], [{ text: t.wTopik, callback_data: "want:topik" }], [{ text: t.wBoth, callback_data: "want:both" }]] },
    });
    return;
  }
  const want = data.slice(5);
  if (!["culture", "topik", "both"].includes(want)) return;
  const { data: before } = await db().from("bot_users").select("want,topik_level,waitlist_at").eq("tg_id", from.id).maybeSingle();
  await db().from("bot_users").update({ want, ...(before?.waitlist_at ? {} : { waitlist_at: new Date().toISOString() }) }).eq("tg_id", from.id);
  await tgCall("sendMessage", { chat_id: chatId, text: t.waitOk + (want === "topik" ? t.waitTopik : "") });
  if (!before?.want) {
    const { count } = await db().from("bot_users").select("tg_id", { count: "exact", head: true }).not("waitlist_at", "is", null).in("lead_stage", ["new", "contacted"]);
    const lv = before?.topik_level ?? "?";
    const LV: Record<string, string> = { "0": "급수 없음", "4": "4급+", "?": "급수 ?" };
    const W: Record<string, string> = { culture: "문화·회화", topik: "TOPIK 준비", both: "둘 다" };
    await notifyOwners(`🙋 관심 학생 +1: ${from.first_name ?? ""}${from.username ? ` (@${from.username})` : ""}\n${LV[lv] ?? `${lv}급`} · ${W[want]} — 대기 ${count ?? "?"}명\n관리 화면 [🙋 관심 학생]에서 볼 수 있어요.`);
  }
}

// ───────── 대표: 파일을 보내면 도서관에 저장 ─────────
async function ownerUpload(m: Msg): Promise<boolean> {
  const f = m.document ? { ...m.document, type: "document" } : m.audio ? { ...m.audio, type: "audio" } : m.video ? { ...m.video, type: "video" } : m.photo?.length ? { ...m.photo[m.photo.length - 1], type: "photo" } : null;
  if (!f) return false;
  const cap = (m.caption ?? "").trim();
  // 분류: 영어(#tests) 또는 한국어(#기출·#쓰기·#어휘·#유형별 …) — 2026-12-03
  const CAT_ALIAS: Record<string, string> = {
    tests: "tests", 기출: "tests", 시험: "tests", 모의고사: "tests", 듣기: "tests", 읽기: "tests",
    writing: "writing", 쓰기: "writing",
    words: "words", 어휘: "words", 단어: "words", 문법: "words", 표현: "words", 오늘의표현: "words",
    guide: "guide", 유형별: "guide", 가이드: "guide", 팁: "guide", 안내: "guide",
  };
  const hashes = [...cap.matchAll(/#([^\s#]+)/gu)].map((x) => x[1]);
  const tag = hashes.map((h) => CAT_ALIAS[h.toLowerCase()]).find(Boolean) ?? "";
  if (!tag) {
    await tgCall("sendMessage", { chat_id: m.chat.id, text: "📥 자료실에 넣으려면 캡션에 분류를 붙여 다시 보내 주세요.\n#tests·#기출 (TOPIK 문제·모의) · #writing·#쓰기 · #words·#어휘·#문법 · #guide·#유형별 (안내서)\n다른 해시태그도 같이 붙이면 자료 설명에 남아요.\n예) #쓰기 #51쓰기 TOPIK II 51–52 yozish mashqlari" });
    return true;
  }
  const title = (cap.replace(/#[^\s#]+/gu, "").replace(/\s+/g, " ").trim() || f.file_name || f.title || "Material").slice(0, 120);
  const tags = hashes.map((h) => `#${h}`).join(" ");
  const { data, error } = await db().from("library_items").insert({ category: tag, title, description: tags || null, file_id: f.file_id, file_type: f.type }).select("id").single();
  await tgCall("sendMessage", { chat_id: m.chat.id, text: error ? "저장 실패 — Supabase에 0007 SQL을 실행했는지 확인해 주세요." : `✅ 자료실에 저장했어요 (#${data.id} · ${CAT_KO[tag]}: ${title}).\n학생에게 보이는 이름은 우즈벡어로 바꿔 주세요 — 관리 화면 [📦 자료].` });
  return true;
}

// ───────── 들어온 메시지·버튼 처리 ─────────
export async function onMessage(m: Msg, origin: string) {
  if (m.chat.type !== "private" || !m.from) return;
  const from = m.from;
  const owner = isOwnerId(from.id);
  // 대표가 비공개 보관 채널의 글을 봇에게 전달하면 → 보관 채널로 기억
  if (owner && m.forward_origin?.type === "channel" && m.forward_origin.chat && `@${m.forward_origin.chat.username ?? ""}`.toLowerCase() !== CHANNEL.toLowerCase()) {
    const ch = m.forward_origin.chat;
    await setSetting("archive_channel", String(ch.id));
    await tgCall("sendMessage", { chat_id: m.chat.id, text: `🗄 보관 채널로 연결했어요: ${ch.title ?? ch.id}\n봇이 이 채널의 관리자(메시지 게시 권한)여야 해요. 이제 관리 화면 [📝 기출]에서 파일을 올리면 여기에 보관돼요.` });
    return;
  }
  // 대표: 듣기 문제 녹음 (/rec → 대본 → 음성 메시지)
  if (owner && m.voice) return saveVoice(m.chat.id, m.voice.file_id);
  if (owner && (await ownerUpload(m))) return;
  const text = (m.text ?? "").trim();
  const rec = owner ? text.match(/^(?:\/rec|녹음)(?:\s+(\d+))?$/) : null;
  if (rec) return sendScript(m.chat.id, rec[1] ? Number(rec[1]) : undefined);
  // 대표: 릴스 캠페인 (/reel 또는 "릴스 올렸어") — reelcamp.ts
  if (owner && (text === "/reel" || (text.length < 30 && /릴스/.test(text)))) {
    for (const c of CAMPAIGNS) { const k = await campaignCard(c.id); await tgCall("sendMessage", { chat_id: m.chat.id, text: k.text, ...(k.kb ? { reply_markup: k.kb } : {}) }); }
    return;
  }

  // 대표 전용: 학생 화면(우즈벡어) ↔ 한국어
  if (owner && (text === "/uz" || text === "/ko")) {
    await remember(from, { lang: text === "/uz" ? "view:uz" : "view:ko" });
    const l: L = text === "/uz" ? "uz" : "ko";
    await tgCall("sendMessage", { chat_id: m.chat.id, text: l === "uz" ? "👀 학생 화면(우즈벡어)으로 바꿨어요. 한국어로 돌아가려면 /ko" : "🇰🇷 한국어로 바꿨어요. 학생 화면을 보려면 /uz" });
    await sendMenu(m.chat.id, T[l], true, "", origin);
    return;
  }

  const l = await langOf(from);
  const t = T[l];
  const ownerTip = owner ? (l === "ko" ? "\n\n(대표님께만 한국어로 보여요. 학생 화면 보기: /uz)" : "\n\n(👀 학생 화면 보기 중 · 한국어로: /ko)") : "";

  if (text.startsWith("/start")) {
    const source = text.split(/\s+/)[1] ?? null;
    const sub = await isSubscribed(from.id);
    await remember(from, { source, subscribed: sub });
    if (!sub) { await askToSubscribe(m.chat.id, t); return; }
    await sendMenu(m.chat.id, t, true, ownerTip, origin);
    await handleSource(m.chat.id, from, source, l, origin);
    return;
  }

  await remember(from, {});
  // 자료·접수 도우미는 구독자만
  if (isBtn(text, "materials") || isBtn(text, "reg")) {
    if (!(await isSubscribed(from.id))) { await askToSubscribe(m.chat.id, t); return; }
    if (isBtn(text, "materials")) await sendCategories(m.chat.id, l); else await sendRegGuide(m.chat.id, l);
    return;
  }
  if (isBtn(text, "schedule")) return sendSchedule(m.chat.id, l);
  if (isBtn(text, "classes")) return sendClasses(m.chat.id, from, l, origin);
  if (isBtn(text, "consult")) {
    await tgCall("sendMessage", { chat_id: m.chat.id, text: t.consultText, reply_markup: { inline_keyboard: [[{ text: "🎓 STORY CONSULTING", url: `https://t.me/${CONSULT_BOT}?start=korean_bot` }]] } });
    return;
  }
  // 질문: 봇이 대신 전달하지 않고 반 그룹방·원장 개인 계정으로 바로 연결 (2026-12-10 대표)
  if (isBtn(text, "askQ") || (!owner && text && !text.startsWith("/"))) {
    const r = await askReply(from.id, l);
    await tgCall("sendMessage", { chat_id: m.chat.id, ...r });
    return;
  }
  await sendMenu(m.chat.id, t, false, ownerTip, origin);
}

export async function onCallback(c: Cb, origin = "") {
  const chatId = c.message?.chat.id ?? c.from.id;
  const data = c.data ?? "";
  const l = await langOf(c.from);
  const t = T[l];
  // 대표: 릴스 캠페인 버튼 camp:<id>:<go|r|x>
  if (data.startsWith("camp:") && isOwnerId(c.from.id)) {
    const [, id, act] = data.split(":");
    let note = "";
    if (act === "go") { const r = await startCampaign(id, c.from.id); note = typeof r === "string" ? r : "시작했어요. PDF를 지금 채널에 올려요."; }
    else if (act === "x") { await cancelCampaign(id, c.from.id); note = "남은 단계를 취소했어요"; }
    await tgCall("answerCallbackQuery", { callback_query_id: c.id, text: note });
    if (act === "go") await runCampaigns(origin).catch(() => null);
    const k = await campaignCard(id);
    if (c.message?.message_id) await tgCall("editMessageText", { chat_id: chatId, message_id: c.message.message_id, text: k.text, ...(k.kb ? { reply_markup: k.kb } : {}) });
    return;
  }
  if (data === "sub") {
    const sub = await isSubscribed(c.from.id);
    await remember(c.from, { subscribed: sub });
    await tgCall("answerCallbackQuery", { callback_query_id: c.id, text: sub ? t.subOk : t.subNo, show_alert: !sub });
    if (sub) {
      await sendMenu(chatId, t, true, "", origin);
      await logEvent(c.from.id, "bot", "subscribe", "구독 확인");
      // 채널 버튼(자료 받기·대기 명단)으로 왔다가 구독부터 한 경우 → 원래 하려던 것 이어서
      const { data } = await db().from("bot_users").select("source").eq("tg_id", c.from.id).maybeSingle();
      await handleSource(chatId, c.from, data?.source ?? null, l, origin);
    }
    return;
  }
  await tgCall("answerCallbackQuery", { callback_query_id: c.id });
  if (!(await isSubscribed(c.from.id))) { await askToSubscribe(chatId, t); return; }
  if (data === "wait") return startWait(chatId, c.from, l);
  if (data.startsWith("lv:") || data.startsWith("want:")) return answerWait(chatId, c.from, data, l);
  if (data === "cats") return sendCategories(chatId, l);
  if (data === "reg") return sendRegGuide(chatId, l);
  if (data.startsWith("cat:")) { const [, cat, off] = data.split(":"); return sendCategory(chatId, cat, l, Number(off) || 0); }
  if (data.startsWith("item:")) return sendItem(chatId, Number(data.slice(5)), l);
}
