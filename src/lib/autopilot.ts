import "server-only";
import { ImageResponse } from "next/og";
import { db, logEvent } from "./db";
import { BOT_USERNAME, OWNER_IDS } from "./env";
import { CHANNEL, SIGN, tagLine, HASHTAGS, postNextQuiz, SLOT_RANGE } from "./channel";
import { CONSULT_BOT, postNextApproved } from "./news";
import { postNextListening } from "./listening";
import { CARD_COLS2, CARD_COLS3, NAVY, RED, BLUE, SKY, div, font, nextCard, sendPhoto, type Card } from "./cards";
import { getSetting, setSetting, autoApprove, pastOn } from "./settings";
import { runExamCampaign } from "./exams";
import { tgCall } from "./tg";
import { postNextPast, postPastAnswers } from "./past";
import { classLines, seatsLeft, postClassDeadlines } from "./classpost";
import { postFollow } from "./announce";

// 자동 운영 — 경쟁 채널(ONLINE TOPIK, 하루 8~9개)의 리듬을 자동으로. 2026-12-09 리부트: 하루 4~5개 → 8~10개.
// 타슈켄트 시간 기준 하루 일정 (🔔 = 알림 소리 나는 글, 나머지는 조용히 — 글이 늘어도 구독자가 채널을 끄지 않게):
//   08시 아침 퀴즈(2~3급) · 10시 표현 카드 🔔(+화·금 투표) · 12시 소식 🔔(없으면 한국 생활·유학·TOPIK 정보)
//   14시 월수금 쓰기 / 화 듣기 / 목·토 읽기 지문 / 일 재미 · 16시 월수금 오답노트 / 나머지 문법·어휘·요령
//   18시 3급 목표 퀴즈 + 오답 해설 🔔 (일 = 주간 정답) · 20시 질문/자료/모집/상담 🔔 · 21시 재미(K-pop·드라마·이모지·문화 퀴즈·밸런스·발음)
// 우즈벡어 고정 문구는 현지인 확인 필요.

const HOUR = 3600_000;
export const tashkentNow = () => new Date(Date.now() + 5 * HOUR);
export const tashkentDow = () => tashkentNow().getUTCDay(); // 0=일 … 6=토
const todayStr = () => tashkentNow().toISOString().slice(0, 10);

type TgRes = { ok: boolean; description?: string; result?: { message_id?: number } };
const post = (text: string, keyboard?: unknown, reply?: number, quiet = false) => tgCall("sendMessage", {
  chat_id: CHANNEL, text: text.slice(0, 4096), link_preview_options: { is_disabled: true }, disable_notification: quiet,
  ...(keyboard ? { reply_markup: keyboard } : {}),
  ...(reply ? { reply_parameters: { message_id: reply, allow_sending_without_reply: true } } : {}),
}) as Promise<TgRes>;

const botBtn = (start: string, text = "📚 Story TOPIK darslari") =>
  BOT_USERNAME ? { inline_keyboard: [[{ text, url: `https://t.me/${BOT_USERNAME}?start=${start}` }]] } : undefined;

// 같은 종류를 20시간 안에 이미 올렸으면 건너뜀 (cron 두 번 불림 방지)
async function postedRecently(kind: Card["kind"], hours = 20) {
  const { data } = await db().from("daily_cards").select("posted_at").eq("kind", kind).not("posted_at", "is", null).order("posted_at", { ascending: false }).limit(1).maybeSingle();
  return !!data?.posted_at && Date.now() - Date.parse(data.posted_at) < hours * HOUR;
}
const markPosted = (id: number, messageId?: number) =>
  db().from("daily_cards").update({ status: "posted", posted_at: new Date().toISOString(), message_id: messageId ?? null }).eq("id", id);

// ───────── ① 쓰기 연습 사진 (월·수·금 14시) ─────────
export async function renderWriting(c: Pick<Card, "tag" | "body_ko">): Promise<ArrayBuffer> {
  // 빈칸을 시험지처럼 넓게, 52번(설명문)은 한 문단으로
  const wide = (t: string) => t.replace(/\(\s*([㉠㉡])\s*\)/g, "(\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0$1\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0)");
  const raw = (c.body_ko ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
  const lines = (c.tag === "52" ? [raw.join(" ")] : raw).map(wide);
  const LABEL = `쓰기 ${c.tag ?? "51"}번 · Yozib ko‘ring`;
  const HINT = "㉠ va ㉡ ga mos javobni izohlarda yozing";
  const all = [LABEL, HINT, ...lines, "Story TOPIK", "· Koreys tili", CHANNEL, "TOPIK II"].join("");
  const [bold, black] = await Promise.all([font(all, 700), font(all, 900)]);
  const len = lines.join("").length;
  const size = len <= 120 ? 44 : len <= 160 ? 40 : 36;
  const tree = div({ width: 1080, height: 1080, flexDirection: "column", padding: "64px 72px", background: `linear-gradient(140deg, #2c2c7c 0%, ${NAVY} 45%, #141440 100%)`, fontFamily: "NotoKR", color: "#fff" },
    div({ justifyContent: "space-between", alignItems: "center" },
      div({ alignItems: "center", gap: 16, fontSize: 36, fontWeight: 900 },
        div({ width: 14, height: 14, borderRadius: 7, background: RED }), div({ width: 14, height: 14, borderRadius: 7, background: BLUE, marginLeft: -8 }), LABEL),
      div({ fontSize: 28, fontWeight: 700, padding: "8px 22px", borderRadius: 40, border: `2px solid ${SKY}`, color: SKY }, "TOPIK II")),
    div({ flexGrow: 1, alignItems: "center" },
      div({ flexDirection: "column", gap: 14, width: "100%", padding: "48px 52px", borderRadius: 28, background: "#fdfdf8", color: "#1b1b3a" },
        ...lines.map((l) => div({ fontSize: size, fontWeight: 700, lineHeight: c.tag === "52" ? 1.75 : 1.5 }, l)))),
    div({ fontSize: 30, fontWeight: 700, color: SKY, marginBottom: 26 }, HINT),
    div({ justifyContent: "space-between", alignItems: "center", fontSize: 30, fontWeight: 700 },
      div({}, CHANNEL), div({ color: "#aab4e6" }, "Story TOPIK · Koreys tili")),
  );
  return new ImageResponse(tree, { width: 1080, height: 1080, fonts: [{ name: "NotoKR", data: bold, weight: 700 }, { name: "NotoKR", data: black, weight: 900 }] }).arrayBuffer();
}

// 지난 쓰기 문제에 모범답안을 답장으로
async function postWritingAnswers(): Promise<string[]> {
  const { data } = await db().from("daily_cards").select(CARD_COLS2).eq("kind", "writing").eq("status", "posted").is("answer_posted_at", null).not("answer", "is", null).order("posted_at").limit(3);
  const out: string[] = [];
  for (const c of (data ?? []) as unknown as Card[]) {
    const r = await post(`✅ #${c.tag ?? "51"}쓰기 — namuna javob\n\n${c.answer}\n\n💡 Ma’nosi to‘g‘ri bo‘lsa, boshqa javob ham to‘g‘ri bo‘lishi mumkin. Javobingizni namuna bilan solishtiring!${SIGN}`, undefined, c.message_id ?? undefined, true);
    if (r.ok) await db().from("daily_cards").update({ answer_posted_at: new Date().toISOString() }).eq("id", c.id);
    out.push(r.ok ? `쓰기 정답 올림(#${c.id})` : `쓰기 정답 실패: ${r.description}`);
  }
  return out;
}

export async function postWriting(c: Card): Promise<string> {
  try {
    const caption = `✍️ #${c.tag ?? "51"}쓰기 · Yozib ko‘ring!\n\n${c.body_uz || "㉠ va ㉡ o‘rniga mos javobni izohlarda yozing 👇"}\n\n✅ Namuna javob keyingi yozish kunida kanalda chiqadi.${tagLine("writing")}${SIGN}`;
    const r = await sendPhoto(await renderWriting(c), caption.slice(0, 1024), null, true); // 댓글로 답 받기 → 버튼 없음
    if (!r.ok) return `쓰기 연습 실패: ${r.description}`;
    await markPosted(c.id, r.result?.message_id);
    return `쓰기 연습 올림(#${c.id})`;
  } catch (e) { return `쓰기 그림 실패: ${String(e).slice(0, 80)}`; }
}

// ───────── ② 팁 세 묶음: 학습 팁 · 오답노트(우즈벡 학생이 자주 틀리는 것) · 정보(TOPIK·한국 생활·유학) ─────────
export const STUDY_TAGS = ["grammar", "word", "tip"];
export const MISTAKE_TAGS = ["mistake"];
export const INFO_TAGS = ["topikinfo", "korea", "study"];
const TIP_LABEL: Record<string, string> = {
  grammar: "📗 Grammatika", word: "📘 So‘z boyligi", tip: "🎯 TOPIK maslahat",
  mistake: "🧯 Ko‘p qilinadigan xato · 오답노트", topikinfo: "📋 TOPIK haqida", korea: "🇰🇷 Koreyada hayot", study: "🎓 Koreyada o‘qish",
};
// 버튼이 붙으면 댓글 칸이 숨겨짐 → 댓글을 받는 글(오답노트·정보)은 버튼 없이, 유학 글만 상담 버튼
const tipButton = (tag: string) => STUDY_TAGS.includes(tag) ? botBtn("lib", "📚 Bepul materiallar · botda")
  : tag === "study" ? { inline_keyboard: [[{ text: "🎓 Bepul konsultatsiya · STORY CONSULTING", url: `https://t.me/${CONSULT_BOT}?start=storytopik` }]] } : undefined;
export async function postTip(c: Card): Promise<string> {
  const head = `${TIP_LABEL[c.tag ?? "tip"] ?? "💡"}${c.body_ko ? ` · ${c.body_ko}` : ""}`;
  const r = await post(`${head}\n\n${c.body_uz ?? ""}${tagLine(c.tag ?? "tip")}${SIGN}`, tipButton(c.tag ?? "tip"), undefined, true);
  if (!r.ok) return `팁 실패: ${r.description}`;
  await markPosted(c.id, r.result?.message_id);
  return `팁 올림(#${c.id})`;
}

// ───────── ③ 참여 질문 (월·수·금·토 20시) ─────────
export async function postQuestion(c: Card): Promise<string> {
  const r = await post(`💬 ${c.question}\n\n${c.body_uz || "Izohlarda yozing 👇"}${SIGN}`);
  if (!r.ok) return `질문 실패: ${r.description}`;
  await markPosted(c.id, r.result?.message_id);
  return `질문 올림(#${c.id})`;
}

// ───────── ④ 자료 소개 (화 20시) — 이번 주 자료실 모음 + 새 파일 하나 (2026-12-03 개편) ─────────
// 채널 글이 자료실에 자동으로 쌓이므로(libsync) 화요일엔 "이번 주 자료실에 들어간 것"을 모아 봇으로 보냄.
// 대표가 봇에 넣은 파일 자료가 있으면 그중 아직 소개 안 한 것 하나를 맨 위에 (구독 확인 → 봇 사용자 명단).
const CAT_UZ: Record<string, string> = { tests: "TOPIK test", writing: "쓰기 — yozish", words: "So‘z va grammatika", guide: "Qo‘llanma" };
const CAT_ICON: Record<string, string> = { tests: "📝", writing: "✍️", words: "📚", guide: "🧭" };
export async function postLibraryDrop(force = false): Promise<string> {
  const sb = db();
  if (!force) {
    const last = await getSetting("last_library_post");
    if (last && Date.now() - Date.parse(last) < 6 * 24 * HOUR) return "자료 소개는 이번 주에 이미 올렸어요";
  }
  if (!BOT_USERNAME) return "NEXT_PUBLIC_BOT_USERNAME 이 없어요";
  const since = new Date(Date.now() - 7 * 24 * HOUR).toISOString();
  const [{ data: file }, { data: fresh }, { count: total }] = await Promise.all([
    sb.from("library_items").select("id,title,description,category,channel_posted_at").eq("active", true).neq("file_type", "link")
      .order("channel_posted_at", { ascending: true, nullsFirst: true }).order("sort").order("id").limit(1).maybeSingle(),
    sb.from("library_items").select("id,title,category").eq("active", true).gte("created_at", since).order("created_at", { ascending: false }).limit(50),
    sb.from("library_items").select("id", { count: "exact", head: true }).eq("active", true),
  ]);
  const week = (fresh ?? []).filter((x) => x.id !== file?.id);
  const newFile = file && !file.channel_posted_at ? file : null;
  if (week.length < 3 && !newFile) return "이번 주 새 자료가 3개 미만이고 새 파일도 없어요 — 건너뜀";

  const byCat: Record<string, number> = {};
  week.forEach((x) => (byCat[x.category] = (byCat[x.category] ?? 0) + 1));
  const lines = [
    "📚 Bu haftaning materiallari — botda bir joyda!",
    "",
    ...(newFile ? [`🆕 Yangi fayl: ${newFile.title}${newFile.description ? ` — ${newFile.description}` : ""}`, ""] : []),
    ...(week.length ? [
      `Shu hafta kanalda chiqqan ${week.length} ta dars botdagi 📚 Materiallar bo‘limiga saqlandi:`,
      ...Object.entries(byCat).map(([k, v]) => `${CAT_ICON[k] ?? "•"} ${CAT_UZ[k] ?? k} — ${v} ta`),
      "",
      ...week.slice(0, 6).map((x) => `▫️ ${x.title}`),
      ...(week.length > 6 ? [`… va yana ${week.length - 6} ta`] : []),
      "",
    ] : []),
    `Jami ${total ?? week.length} ta material. O‘tkazib yuborgan darslaringizni botda mavzu bo‘yicha toping 👇`,
    "",
    `🔎 Kanalda mavzu bo‘yicha qidirish — hashtegni bosing:\n${["expression", "grammar", "word", "tip", "writing", "past", "pdf"].map((k) => HASHTAGS[k]).join(" ")} #51쓰기 #52쓰기`,
  ];
  const kb = { inline_keyboard: [
    ...(newFile ? [[{ text: `📥 ${newFile.title}`.slice(0, 60), url: `https://t.me/${BOT_USERNAME}?start=lib_${newFile.id}` }]] : []),
    [{ text: "📚 Barcha materiallar · bepul", url: `https://t.me/${BOT_USERNAME}?start=lib` }],
  ] };
  const r = await post(lines.join("\n") + SIGN, kb);
  if (!r.ok) return `자료 소개 실패: ${r.description}`;
  const now = new Date().toISOString();
  await setSetting("last_library_post", now);
  if (newFile) await sb.from("library_items").update({ channel_posted_at: now }).eq("id", newFile.id);
  return `자료실 주간 모음 올림(이번 주 ${week.length}개${newFile ? ` + 새 파일 #${newFile.id}` : ""})`;
}

// ───────── ⑤ 수업 모집 (목 20시) — 열린 반이 있으면 반 정보, 없으면 대기 명단 ─────────
const UZ_DAYS = ["", "Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma", "Shanba", "Yakshanba"];
const UZ_MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
const uzD = (d: string) => { const [, m, day] = d.split("-").map(Number); return `${day}-${UZ_MONTHS[m - 1]}`; };

export async function postRecruit(force = false): Promise<string> {
  const today = todayStr();
  if (!force && (await getSetting("last_recruit")) >= new Date(Date.now() + 5 * HOUR - 6 * 24 * HOUR).toISOString().slice(0, 10)) return "모집 글은 이번 주에 이미 올렸어요";
  const sb = db();
  const { data: classes } = await sb.from("classes").select("id,name,level,days,start_time,minutes,starts_on,capacity,fee,fee_note,status,kind,track,min_level,intro_uz,enroll_end").eq("status", "open").order("starts_on", { ascending: true, nullsFirst: false }).limit(3);
  const list = (classes ?? []).filter((c) => (!c.starts_on || c.starts_on >= today) && (!c.enroll_end || c.enroll_end >= today));
  let text: string, kb: unknown;
  if (list.length) {
    const blocks: string[] = [];
    for (const c of list) blocks.push(classLines(c as Parameters<typeof classLines>[0], await seatsLeft(c as { id: string; capacity: number })));
    text = `📢 Story TOPIK — ONLINE GURUHLARGA QABUL OCHIQ!\n\n${blocks.join("\n\n")}\n\n🖥 Har kuni soat 19:00 da (Koreya vaqti) onlayn dars: AI doska darsi, savollar va so‘zlar.\n📝 Ro‘yxatdan o‘tish — botimizda, 1 daqiqa 👇${SIGN}`;
    kb = botBtn("classes", "📝 Guruhga yozilish");
  } else {
    text = `📢 Story TOPIK — birinchi BEPUL onlayn guruh tez orada!\n\n🇰🇷 Koreyadagi hayot, madaniyat, odob va jonli koreys tili — darslikda yo‘q, lekin hayotda eng kerakli narsalar\n✅ Zoom orqali, Koreyadagi jamoa bilan\n👤 TOPIK 2-daraja va undan yuqori o‘quvchilar uchun\n\nℹ️ Bu TOPIK tayyorgarlik guruhi emas. TOPIK uchun — kanaldagi testlar va botdagi materiallar.\n\nQabul ochilganda birinchi bo‘lib bilish uchun navbatga yoziling 👇${SIGN}`;
    kb = botBtn("wait", "🔔 Navbatga yozilish");
  }
  const r = await post(text, kb);
  if (!r.ok) return `모집 글 실패: ${r.description}`;
  await setSetting("last_recruit", today);
  return list.length ? `수업 모집 글 올림(${list.length}반)` : "대기 명단 모집 글 올림(열린 반 없음)";
}

// ───────── ⑥ 무료 유학 상담 (매달 첫 토요일 20시) ─────────
const CONSULT_TEXTS = [
  "🇰🇷 Koreyada o‘qishni rejalashtiryapsizmi?\n\nTOPIK’ga tayyorlanyapsiz, lekin qaysi universitet, qaysi dastur va qancha xarajat bo‘lishini hali bilmayapsizmi?\n\n📌 Til kursi (D-4) • Bakalavr (D-2) • Magistratura\n\nSTORY CONSULTING — Koreyaning o‘zida joylashgan jamoa. Savolingizni yozing, sizga mos dasturni birga tanlaymiz 👇",
  "🎓 TOPIK natijangiz bilan qaysi universitetga kirsa bo‘ladi?\n\n2급 bilan ham, 3–4급 bilan ham imkoniyat bor — faqat to‘g‘ri dasturni tanlash kerak.\n\n✅ Universitet va dastur tanlash\n✅ Hujjatlar ro‘yxati\n✅ Viza bo‘yicha maslahat\n\nKoreyadagi STORY CONSULTING jamoasidan bepul konsultatsiya oling 👇",
  "💸 Koreyada o‘qish qancha turadi?\n\nKontrakt, yotoqxona, oylik xarajat — har bir universitetda har xil. Grant va chegirmalar ham bor.\n\nO‘zingizga mos variantni bilmoqchimisiz? STORY CONSULTING (Koreya) bilan bepul gaplashing 👇",
];
export async function postConsult(force = false): Promise<string> {
  const now = tashkentNow();
  const month = now.toISOString().slice(0, 7);
  if (!force && (await getSetting("last_consult")) === month) return "이번 달 상담 글은 이미 올렸어요";
  const text = CONSULT_TEXTS[now.getUTCMonth() % CONSULT_TEXTS.length] + SIGN;
  const r = await post(text, { inline_keyboard: [[{ text: "🎓 Bepul konsultatsiya · STORY CONSULTING", url: `https://t.me/${CONSULT_BOT}?start=storytopik` }]] });
  if (!r.ok) return `상담 글 실패: ${r.description}`;
  await setSetting("last_consult", month);
  return "유학 상담 글 올림";
}

// ───────── ⑦ 재미 콘텐츠 (매일 21시 + 일요일 14·20시) ─────────
// 읽는 글: kpop · drama · real · proverb  /  참여: balance(투표) · food(메뉴판 읽기) · tongue(발음 챌린지)  /  퀴즈: emoji(이모지 단어) · culture(한국 문화)
export const FUN_DAY = ["kpop", "drama", "real", "proverb"];
export const FUN_NIGHT = ["balance", "food", "tongue"];
export const FUN_QUIZ = ["emoji", "culture"];
const FUN_HEAD: Record<string, string> = {
  tongue: "👅 Tez aytish challenji", emoji: "🧩 Emoji so‘z o‘yini", culture: "🇰🇷 Koreyani bilasizmi?",
  kpop: "🎵 K-pop bilan koreys tili", drama: "🎬 Dramalarda tez-tez eshitiladi", real: "😎 Darslikda vs hayotda", proverb: "📜 Koreys maqoli",
};

export async function renderFood(c: Pick<Card, "question" | "body_ko">): Promise<ArrayBuffer> {
  const place = c.question ?? "분식집";
  const rows = (c.body_ko ?? "").split("\n").map((l) => l.split("|").map((x) => x.trim())).filter((r) => r[0]);
  const TOP = "O‘qib bering!", BOTTOM = "Ovoz chiqarib o‘qing — izohlarda ovozli xabar qoldiring";
  const all = [TOP, BOTTOM, place, "메뉴 MENU", ...rows.flat(), CHANNEL, "Story TOPIK"].join("");
  const [bold, black] = await Promise.all([font(all, 700), font(all, 900)]);
  const CREAM = "#fff8ec", INK = "#3a2412";
  const tree = div({ width: 1080, height: 1080, flexDirection: "column", padding: "60px 72px", background: `linear-gradient(150deg, #d9482b 0%, #b8321c 100%)`, fontFamily: "NotoKR", color: "#fff" },
    div({ justifyContent: "space-between", alignItems: "center" },
      div({ fontSize: 40, fontWeight: 900 }, TOP),
      div({ fontSize: 28, fontWeight: 700, padding: "8px 22px", borderRadius: 40, border: "2px solid #ffd9c9" }, "Story TOPIK")),
    div({ flexGrow: 1, alignItems: "center" },
      div({ flexDirection: "column", width: "100%", padding: "44px 56px", borderRadius: 28, background: CREAM, color: INK },
        div({ justifyContent: "space-between", alignItems: "flex-end", marginBottom: 18, paddingBottom: 18, borderBottom: `4px solid ${INK}` },
          div({ fontSize: 58, fontWeight: 900 }, place), div({ fontSize: 30, fontWeight: 700, color: "#b8321c" }, "메뉴 MENU")),
        ...rows.map((r) => div({ justifyContent: "space-between", fontSize: 46, fontWeight: 700, padding: "12px 0" }, div({}, r[0]), div({ color: "#b8321c" }, r[1] ?? ""))))),
    div({ fontSize: 30, fontWeight: 700, color: "#ffe3d6", marginBottom: 22 }, BOTTOM),
    div({ justifyContent: "space-between", fontSize: 30, fontWeight: 700 }, div({}, CHANNEL), div({ color: "#ffd9c9" }, "TOPIK · Koreys tili")),
  );
  return new ImageResponse(tree, { width: 1080, height: 1080, fonts: [{ name: "NotoKR", data: bold, weight: 700 }, { name: "NotoKR", data: black, weight: 900 }] }).arrayBuffer();
}

export async function postFun(c: Card): Promise<string> {
  const tag = c.tag ?? "kpop";
  let r: TgRes;
  if (tag === "balance") {
    const opts = (c.options ?? []).slice(0, 10);
    if (opts.length < 2) return "투표 선택지가 2개 이상 필요해요";
    r = (await tgCall("sendPoll", { chat_id: CHANNEL, question: `⚖️ ${c.question ?? ""}`.slice(0, 300), options: opts.map((t) => ({ text: t.slice(0, 100) })), is_anonymous: true, disable_notification: true })) as TgRes;
  } else if (FUN_QUIZ.includes(tag)) {
    const opts = (c.options ?? []).slice(0, 10);
    const correct = opts.indexOf(c.answer ?? "");
    if (correct < 0) return "정답이 선택지에 없어요 — 정답을 선택지와 똑같이 써 주세요";
    r = (await tgCall("sendPoll", { chat_id: CHANNEL, question: `${FUN_HEAD[tag]}\n${c.question ?? ""}`.slice(0, 300), options: opts.map((t) => ({ text: t.slice(0, 100) })), type: "quiz", correct_option_id: correct, is_anonymous: true, disable_notification: true, ...(c.note_uz ? { explanation: c.note_uz.slice(0, 200) } : {}) })) as TgRes;
  } else if (tag === "tongue") {
    r = await post(`${FUN_HEAD.tongue}\n\n🗣 ${c.expr_ko ?? ""}\n\n🇺🇿 ${c.meaning_uz ?? ""}\n\n${c.body_uz ?? ""}${SIGN}`, undefined, undefined, true); // 댓글에 음성 → 버튼 없음
  } else if (tag === "food") {
    try {
      const caption = `🍜 O‘qish challenji · ${c.question ?? ""}\n\n${c.body_uz || "Menyuni ovoz chiqarib o‘qing va izohlarda 🎙 ovozli xabar qoldiring! Qaysi taomni buyurtma qilardingiz?"}${SIGN}`;
      r = await sendPhoto(await renderFood(c), caption.slice(0, 1024), null, true); // 댓글에 음성 → 버튼 없음
    } catch (e) { return `메뉴판 그림 실패: ${String(e).slice(0, 80)}`; }
  } else {
    const ex = (c.examples ?? []).map((x) => `📝 ${x.ko}\n— ${x.uz}`).join("\n");
    const head = `${FUN_HEAD[tag] ?? "✨"}\n\n🇰🇷 ${c.expr_ko ?? ""}${c.meaning_uz ? ` — ${c.meaning_uz}` : ""}`;
    const kb = c.url ? { inline_keyboard: [[{ text: tag === "kpop" ? "▶️ Rasmiy MV (YouTube)" : "🔗 Ko‘rish", url: c.url }]] } : botBtn("lib", "📚 Bepul materiallar · botda");
    r = await post(`${head}\n\n${c.body_uz ?? ""}${ex ? `\n\n${ex}` : ""}${tagLine(tag)}${SIGN}`, kb, undefined, true);
  }
  if (!r.ok) return `재미 콘텐츠 실패: ${r.description}`;
  await markPosted(c.id, r.result?.message_id);
  return `재미 콘텐츠 올림(#${c.id} ${tag})`;
}

async function postNextFun(tags: string[]): Promise<string> {
  const sb = db();
  const { data: last } = await sb.from("daily_cards").select("posted_at").eq("kind", "fun").in("tag", tags).not("posted_at", "is", null).order("posted_at", { ascending: false }).limit(1).maybeSingle();
  if (last?.posted_at && Date.now() - Date.parse(last.posted_at) < 20 * HOUR) return "재미 콘텐츠 오늘 이미 올림";
  const st = (await autoApprove()) ? ["approved", "draft"] : ["approved"];
  const { data, error } = await sb.from("daily_cards").select(CARD_COLS3).eq("kind", "fun").in("tag", tags).in("status", st).order("sort").order("id").limit(1).maybeSingle();
  if (error) return "재미 콘텐츠 표 확인 필요 (0009 SQL)";
  if (!data) return "창고에 재미 콘텐츠가 없어요";
  const r = await postFun(data as unknown as Card);
  await logEvent(null, "auto", "fun", r);
  return r;
}

// ───────── 시간대별 실행 ─────────
async function postNextTip(tags: string[]): Promise<string | null> {
  const c = await nextCard("tip", tags);
  if (!c) return null;
  const r = await postTip(c);
  await logEvent(null, "auto", c.tag ?? "tip", r);
  return r;
}

async function postNextOf(kind: "writing" | "question"): Promise<string> {
  if (await postedRecently(kind)) return `${kind} 오늘 이미 올림`;
  const c = await nextCard(kind);
  const name = { writing: "쓰기 연습", question: "참여 질문" }[kind];
  if (!c) return `창고에 ${name}가 없어요`;
  const r = kind === "writing" ? await postWriting(c) : await postQuestion(c);
  await logEvent(null, "auto", kind, r);
  return r;
}

// 08시: 아침 퀴즈 (2~3급, 짧게)
export async function runEarly(): Promise<string[]> {
  return [(await postNextQuiz("early")) ?? "아침 퀴즈 창고가 비었어요"];
}

// 12시: 승인된 소식이 있으면 소식, 없으면 정보 글(TOPIK·한국 생활·유학) — 이 시간은 비지 않게
export async function runNoon(): Promise<string[]> {
  const news = await postNextApproved();
  if (news.startsWith("소식 올림")) return [news];
  return [news, (await postNextTip(INFO_TAGS)) ?? "정보 글 창고가 비었어요"];
}

// 14시: 월·수·금 = 쓰기 연습(+지난 쓰기 정답) / 화 = 듣기(녹음 있으면) / 목·토 = 읽기 지문 문제 / 일 = 재미  + 시험 당일 실시간 글
// 기출 원문은 허락받기 전까지 쉼 — [⚙️ 자동]에서 켜면 목요일에 다시 올라감
export async function runAfternoon(): Promise<string[]> {
  const d = tashkentDow();
  const out: string[] = [];
  const reading = async () => (await postNextQuiz("reading")) ?? (await postNextTip(STUDY_TAGS)) ?? "읽기 문제·팁 창고가 비었어요";
  if (d === 1 || d === 3 || d === 5) { out.push(...await postWritingAnswers()); out.push(await postNextOf("writing")); }
  else if (d === 2) out.push((await postNextListening()) ?? await reading());
  else if (d === 4) out.push(((await pastOn()) ? await postNextPast() : null) ?? await reading());
  else if (d === 6) out.push(await reading());
  else out.push(await postNextFun(FUN_DAY)); // 일요일
  out.push(...await runExamCampaign("afternoon"));
  return out;
}

// 16시: 월·수·금 = 오답노트 / 화·목·토·일 = 문법·어휘·요령 (한쪽이 비면 다른 쪽)
export async function runTeatime(): Promise<string[]> {
  const d = tashkentDow();
  const order = d === 1 || d === 3 || d === 5 ? [MISTAKE_TAGS, STUDY_TAGS] : [STUDY_TAGS, MISTAKE_TAGS];
  return [(await postNextTip(order[0])) ?? (await postNextTip(order[1])) ?? "팁 창고가 비었어요"];
}

// 21시: 재미 — 월·수·일 퀴즈(이모지·문화) / 화·금 읽는 글(K-pop·드라마·실제 한국어·속담) / 목·토 참여(밸런스·메뉴판·발음)
export async function runNight(): Promise<string[]> {
  const main = [FUN_QUIZ, FUN_QUIZ, FUN_DAY, FUN_QUIZ, FUN_NIGHT, FUN_DAY, FUN_NIGHT][tashkentDow()];
  const out: string[] = [];
  for (const tags of [main, ...[FUN_QUIZ, FUN_DAY, FUN_NIGHT].filter((t) => t !== main)]) {
    const r = await postNextFun(tags);
    out.push(r);
    if (!r.startsWith("창고에")) break; // 그 묶음이 비었을 때만 다른 묶음으로
  }
  return out;
}

// 20시: 월·수·금·토 = 참여 질문 (매달 첫 토요일 = 유학 상담) / 화 = 자료 소개 / 목 = 수업 모집 / 일 = 밸런스 게임·메뉴판 읽기  + 시험 글
export async function runEvening(): Promise<string[]> {
  const now = tashkentNow();
  const d = now.getUTCDay();
  const out: string[] = [...await postPastAnswers()]; // 오늘 기출의 정답·해설
  if (d === 6 && now.getUTCDate() <= 7) out.push(await postConsult());
  else if (d === 1 || d === 3 || d === 5 || d === 6) out.push(await postNextOf("question"));
  else if (d === 2) out.push(await postLibraryDrop());
  else if (d === 4) out.push(await postRecruit());
  else if (d === 0) out.push(await postNextFun(FUN_NIGHT));
  out.push(...await runExamCampaign("evening"));
  out.push(...await postClassDeadlines()); // 반 신청 마감 2일 전 (2026-12-03)
  const fol = await postFollow(); if (fol) out.push(fol); // 공지 후속 글
  await logEvent(null, "auto", "evening", out.join(" · "));
  return out;
}

// ───────── 창고 점검: 남은 날 수 ─────────
// 한 주에 쓰는 양 (2026-12-09 편성 기준)
export const KIND_KO: Record<string, string> = {
  quiz_early: "아침 퀴즈 (2~3급)", quiz_evening: "저녁 퀴즈 (3급 + 오답 해설)", quiz_reading: "읽기 지문 문제",
  expression: "표현 카드", poll: "투표", writing: "쓰기 연습", mistake: "오답노트", study: "문법·어휘·요령", info: "정보 (TOPIK·생활·유학)",
  question: "참여 질문", fun_read: "재미: 읽는 글", fun_join: "재미: 밸런스·메뉴판·발음", fun_quiz: "재미: 이모지·문화 퀴즈", tip: "팁", fun: "재미 콘텐츠",
};
export async function stock(): Promise<{ kind: string; left: number; days: number }[]> {
  const sb = db();
  const st = (await autoApprove()) ? ["draft", "approved"] : ["approved"];
  const card = async (kind: string, tags?: string[]) => {
    let q = sb.from("daily_cards").select("id", { count: "exact", head: true }).eq("kind", kind).in("status", st);
    if (tags) q = q.in("tag", tags);
    return (await q).count ?? 0;
  };
  const quiz = async (slot: keyof typeof SLOT_RANGE) =>
    (await sb.from("channel_posts").select("id", { count: "exact", head: true }).eq("status", "queued").gte("sort", SLOT_RANGE[slot][0]).lt("sort", SLOT_RANGE[slot][1])).count ?? 0;
  const rows: [string, number, Promise<number>][] = [
    ["quiz_early", 7, quiz("early")], ["expression", 7, card("expression")], ["poll", 2, card("poll")], ["info", 7, card("tip", INFO_TAGS)],
    ["writing", 3, card("writing")], ["quiz_reading", 3, quiz("reading")], ["mistake", 3, card("tip", MISTAKE_TAGS)], ["study", 4, card("tip", STUDY_TAGS)],
    ["quiz_evening", 6, quiz("evening")], ["question", 4, card("question")],
    ["fun_read", 3, card("fun", FUN_DAY)], ["fun_join", 3, card("fun", FUN_NIGHT)], ["fun_quiz", 3, card("fun", FUN_QUIZ)],
  ];
  return Promise.all(rows.map(async ([kind, perWeek, n]) => { const left = await n; return { kind, left, days: Math.floor((left / perWeek) * 7) }; }));
}

// 월요일 아침: 2주 치 밑으로 떨어진 게 있으면 대표에게 한 번 알림
export async function stockAlert(origin: string): Promise<string | null> {
  if (tashkentDow() !== 1) return null;
  const low = (await stock()).filter((s) => s.days < 14);
  if (!low.length) return null;
  const text = `📦 자동 운영 창고가 줄었어요\n\n${low.map((s) => `• ${KIND_KO[s.kind]}: ${s.left}개 (약 ${s.days}일 치)`).join("\n")}\n\nClaude 대화에서 "다음 묶음 만들어줘"라고 하면 채워 드려요.`;
  await Promise.all(OWNER_IDS.map((id) => tgCall("sendMessage", {
    chat_id: id, text, reply_markup: { inline_keyboard: [[{ text: "⚙️ 자동 운영 보기", web_app: { url: `${origin}/app?to=/admin/auto` } }]] },
  })));
  return `창고 알림(${low.length}종)`;
}
