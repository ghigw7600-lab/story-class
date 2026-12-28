import "server-only";
import { db, logEvent } from "./db";
import { tgCall } from "./tg";
import { BOT_USERNAME } from "./env";
import { CHANNEL, SIGN } from "./channel";
import { claudeJSON, hasClaude } from "./claude";
export { hasClaude };

// ───────── 설정 ─────────
export const CONSULT_BOT = ((process.env.CONSULT_BOT_USERNAME ?? "").trim() || "storyconsulting_bot").replace(/^@/, "");
const MAX_PER_RUN = 12;            // 한 번 모을 때 Claude에게 보내는 최대 글 수 (비용 상한)
const MAX_AGE_DAYS = 4;            // 이보다 오래된 글은 안 가져옴

export type NewsItem = {
  id: number; url: string; title: string | null; snippet: string | null; source_name: string | null;
  published_at: string | null; status: "draft" | "approved" | "posted" | "rejected" | "ignored";
  kind: string | null; cta: "class" | "consult"; title_ko: string | null; summary_ko: string | null;
  title_uz: string | null; body_uz: string | null; posted_at: string | null; created_at: string;
};
export const NEWS_COLS = "id,url,title,snippet,source_name,published_at,status,kind,cta,title_ko,summary_ko,title_uz,body_uz,posted_at,created_at";

// ───────── RSS 읽기 (RSS 2.0 · Atom 기본만) ─────────
const unescape = (s: string) => s
  .replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/&amp;/g, "&");
// CDATA 벗기기 → 글자 되돌리기 → 태그 지우기 → 한 번 더 (구글 뉴스는 태그가 이중으로 감싸져 옴)
const decode = (s: string) => unescape(unescape(s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")).replace(/<[^>]+>/g, " "))
  .replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const tag = (block: string, name: string) => {
  const m = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, "i"));
  return m ? decode(m[1]) : "";
};

type FeedEntry = { url: string; title: string; snippet: string; source: string; published: Date | null };

export function parseFeed(xml: string): FeedEntry[] {
  const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) ?? [];
  return blocks.map((b) => {
    let url = tag(b, "link");
    if (!url) url = (b.match(/<link[^>]*href="([^"]+)"/i) ?? [])[1] ?? "";
    let title = tag(b, "title");
    let source = tag(b, "source");
    // 구글 뉴스 제목은 "제목 - 언론사" 모양
    if (!source && / - [^-]+$/.test(title)) { source = title.replace(/^.* - /, ""); }
    if (source && title.endsWith(` - ${source}`)) title = title.slice(0, -(source.length + 3));
    const snippet = tag(b, "description") || tag(b, "summary") || tag(b, "content");
    const d = tag(b, "pubDate") || tag(b, "published") || tag(b, "updated");
    const published = d && !Number.isNaN(Date.parse(d)) ? new Date(d) : null;
    // 요약 칸이 "제목 + 언론사"뿐이면 제목만 있는 글로 봄
    const bare = snippet.replace(source, "").replace(/\s+/g, " ").trim();
    return { url: url.trim(), title, snippet: !bare || bare === title ? "" : snippet.slice(0, 1500), source, published };
  }).filter((e) => /^https?:\/\//.test(e.url) && e.title);
}

async function fetchText(url: string, ms = 8000) {
  const r = await fetch(url, { headers: { "user-agent": "Mozilla/5.0 (Story TOPIK news bot)" }, signal: AbortSignal.timeout(ms), redirect: "follow" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return await r.text();
}

// ───────── Claude 요약 ─────────
const SYSTEM = `You write short posts for a Telegram channel "TOPIK | Koreys Tilli 🇰🇷" run by Story TOPIK (online TOPIK classes) and STORY CONSULTING (a Korea-based study-abroad agency). Readers: young people in Uzbekistan who want to study and live in Korea.

Decide if the news item is useful for them: TOPIK exam (dates, registration, results, changes), Korean study visas (D-2, D-4), international student policy, scholarships (GKS etc.), university admission for foreigners, life/work rules for international students in Korea, Korean language learning. Also useful: what is trending in Korea now, part-time job market mood, news fans love about K-pop idols and K-dramas popular in Uzbekistan (comebacks, concerts, behind stories), light Korean culture (food, convenience stores, campus life). Not useful: celebrity dating/marriage/scandal, unknown celebrities, unrelated politics, rumors, crime, local news, ads, items only about other countries' students with no general lesson.

STRICT RULES
- Use ONLY facts written in the given text. Never add dates, numbers, names or rules that are not in the text. If the text is only a headline, write a short teaser of what the headline says and tell readers to open the link — do not guess details.
- Do not copy sentences from the article; rewrite briefly in your own words.
- Uzbek: Latin script, simple everyday standard Uzbek as locals write it on Telegram (natural local phrasing, not word-for-word translation). Short: title max 70 characters, body 2-4 short sentences, max 350 characters. You may use 1-2 emoji. Useful local words: "qabullar ochiq", "talablar", "grant", "til o'rgatish markazi", "viza cho'zdirish", "asqotadi", "Xullas, ...".
- Tone: like an older friend living in Korea telling younger students "did you hear?" — casual and light, not a news article. Title = a hook or question that makes them curious (not a headline with statistics).
- No exaggeration, no promises.

Reply with ONLY a JSON object, no other text:
{"relevant": true|false, "kind": "trend"|"job"|"visa"|"kpop"|"kfun"|"topik"|"study", "cta": "class"|"consult", "title_ko": "...", "summary_ko": "대표 확인용 한국어 2~3문장", "title_uz": "...", "body_uz": "..."}
cta: "class" for TOPIK/Korean-language and K-pop/K-drama/Korean culture topics, "consult" for visa/admission/scholarship/job/life-in-Korea topics. If not relevant, still fill title_ko and summary_ko briefly and leave the uz fields empty.`;

type Draft = { relevant: boolean; kind?: string; cta?: string; title_ko?: string; summary_ko?: string; title_uz?: string; body_uz?: string };

async function askClaude(e: { title: string; snippet: string; source: string; url: string; published?: string }): Promise<Draft> {
  const user = `Source: ${e.source || "-"}\nDate: ${e.published ?? "-"}\nURL: ${e.url}\nTitle: ${e.title}\nText: ${e.snippet || "(headline only)"}`;
  return claudeJSON<Draft>(SYSTEM, user);
}

const draftFields = (d: Draft) => ({
  status: d.relevant && d.title_uz && d.body_uz ? "draft" : "ignored",
  kind: ["trend", "job", "visa", "kpop", "kfun", "topik", "study"].includes(d.kind ?? "") ? d.kind : null,
  cta: d.cta === "consult" ? "consult" : "class",
  title_ko: d.title_ko ?? null, summary_ko: d.summary_ko ?? null,
  title_uz: d.title_uz?.slice(0, 120) || null, body_uz: d.body_uz?.slice(0, 700) || null,
});

// 여러 개를 한 번에 4개씩
async function inBatches<T>(list: T[], size: number, fn: (x: T) => Promise<void>) {
  for (let i = 0; i < list.length; i += size) await Promise.all(list.slice(i, i + size).map(fn));
}

// ───────── ① 모으기: RSS → 새 글만 → Claude 초안 ─────────
export async function collectNews(): Promise<{ drafts: number; ignored: number; errors: string[] }> {
  const sb = db();
  const errors: string[] = [];
  if (!hasClaude()) return { drafts: 0, ignored: 0, errors: ["ANTHROPIC_API_KEY가 없어서 요약을 못 해요 (Vercel 환경변수)"] };
  const { data: sources } = await sb.from("news_sources").select("id,name,url").eq("active", true);
  const fresh: (FeedEntry & { source_id: number })[] = [];
  const cutoff = Date.now() - MAX_AGE_DAYS * 86400000;
  await Promise.all((sources ?? []).map(async (s) => {
    try {
      const items = parseFeed(await fetchText(s.url));
      items.filter((e) => !e.published || e.published.getTime() > cutoff).forEach((e) => fresh.push({ ...e, source_id: s.id }));
    } catch (e) { errors.push(`${s.name}: ${String(e).slice(0, 80)}`); }
  }));
  // 이미 가져온 글 빼기
  const urls = [...new Set(fresh.map((e) => e.url))];
  const seen = new Set<string>();
  for (let i = 0; i < urls.length; i += 100) {
    const { data } = await sb.from("news_items").select("url").in("url", urls.slice(i, i + 100));
    (data ?? []).forEach((r) => seen.add(r.url));
  }
  // 제목이 같은 글(여러 언론사 같은 보도)도 하나만
  const titles = new Set<string>();
  const todo = fresh
    .filter((e) => !seen.has(e.url))
    .sort((a, b) => (b.published?.getTime() ?? 0) - (a.published?.getTime() ?? 0))
    .filter((e) => { const k = e.title.replace(/\s+/g, "").slice(0, 30); if (titles.has(k)) return false; titles.add(k); return true; })
    .slice(0, MAX_PER_RUN);

  let drafts = 0, ignored = 0;
  await inBatches(todo, 4, async (e) => {
    try {
      const d = await askClaude({ title: e.title, snippet: e.snippet, source: e.source, url: e.url, published: e.published?.toISOString() });
      const f = draftFields(d);
      const { error } = await sb.from("news_items").insert({
        source_id: e.source_id, url: e.url, title: e.title, snippet: e.snippet || null, source_name: e.source || null,
        published_at: e.published?.toISOString() ?? null, ...f,
      });
      if (!error) { if (f.status === "draft") drafts++; else ignored++; }
    } catch (err) { errors.push(`요약 실패: ${e.title.slice(0, 30)} (${String(err).slice(0, 60)})`); }
  });
  await logEvent(null, "news", "collect", `초안 ${drafts} · 관련없음 ${ignored} · 오류 ${errors.length}`);
  return { drafts, ignored, errors };
}

// 대표가 직접 링크(+본문)를 넣어 초안 만들기 — TOPIK 공식 공지 등 RSS가 없는 곳
export async function draftFromLink(url: string, pasted: string): Promise<{ ok: boolean; error?: string }> {
  let title = "", text = pasted;
  if (!pasted) {
    try {
      const html = await fetchText(url, 10000);
      title = decode((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) ?? [])[1] ?? "");
      const body = html.replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, " ");
      text = decode(body).slice(0, 6000);
    } catch (e) { return { ok: false, error: `페이지를 못 읽었어요 (${String(e).slice(0, 60)}) — 본문을 복사해 붙여 넣어 주세요` }; }
  }
  try {
    const d = await askClaude({ title: title || "(대표가 넣은 글)", snippet: text.slice(0, 6000), source: new URL(url).hostname, url });
    const f = draftFields({ ...d, relevant: true });
    if (!f.title_uz) return { ok: false, error: "요약을 못 만들었어요 — 본문을 붙여 넣고 다시 해 주세요" };
    const { error } = await db().from("news_items").upsert({ url, title: title || d.title_ko || null, snippet: text.slice(0, 1500) || null, source_name: new URL(url).hostname, ...f, status: "draft" }, { onConflict: "url" });
    return error ? { ok: false, error: "저장 실패 — 0003 SQL을 실행했는지 확인해 주세요" } : { ok: true };
  } catch (e) { return { ok: false, error: String(e).slice(0, 100) }; }
}

// ───────── ② 올리기 ─────────
// 같은 소식을 함께 올릴 채널 — 12-15 대표: @storytopik1234(동료 채널, 수업 봇 관리자 권한 받아 둠) 연결은 만들었지만 **보류**.
// 바꿀 때: 아래 MIRROR_DEFAULT 또는 환경변수 NEWS_MIRROR_CHANNELS (쉼표로 여러 개, "-"면 끔).
// 수업 봇(@storykorean_bot)이 그 채널 관리자(글 올리기 권한)여야 함. 거기서 실패해도 메인 채널 글은 그대로.
// 형식: "채널" 또는 "채널:consult" — consult를 붙이면 유학 관련 소식(cta=consult)만 올림
// 2026-12-28: 유학원 채널(STORY CONSULTING, @butunjahon_edu)은 골라낸 글만. 표시는 summary_ko 맨 앞:
//   [컨설팅] = 두 채널 모두 · [컨설팅전용] = 컨설팅 채널에만. 채널 규칙 "consult" = 이 표시가 있는 글.
export const CONSULT_TAG = "[컨설팅]";
export const CONSULT_ONLY_TAG = "[컨설팅전용]";
export const consultOnly = (n: { summary_ko: string | null }) => (n.summary_ko ?? "").startsWith(CONSULT_ONLY_TAG);
export const toConsulting = (n: { summary_ko: string | null }) => consultOnly(n) || (n.summary_ko ?? "").startsWith(CONSULT_TAG);
const MIRROR_DEFAULT = "@butunjahon_edu:consult";
export type Mirror = { chat: string; only: "all" | "consult" };
export const NEWS_MIRRORS: Mirror[] = ((process.env.NEWS_MIRROR_CHANNELS ?? "").trim() || MIRROR_DEFAULT)
  .split(",").map((s) => s.trim()).filter((s) => s && s !== "-")
  .map((s) => {
    const [chat, rule] = s.split(":").map((x) => x.trim());
    return { chat, only: rule === "consult" ? "consult" : "all" } as Mirror;
  })
  .filter((m) => m.chat && m.chat !== CHANNEL);

export async function postNews(n: NewsItem): Promise<{ ok: boolean; error?: string; mirror?: string }> {
  const icon = NEWS_ICON[n.kind ?? ""] ?? "📰";
  const body = `${icon} ${n.title_uz ?? ""}\n\n${n.body_uz ?? ""}${n.source_name ? `\n\n🔗 Manba: ${n.source_name}` : ""}`;
  const cta = n.cta === "consult"
    ? { text: "🎓 STORY CONSULTING · bepul konsultatsiya", url: `https://t.me/${CONSULT_BOT}?start=channel` }
    : BOT_USERNAME ? { text: "📚 Story TOPIK darslari", url: `https://t.me/${BOT_USERNAME}?start=channel` } : null;
  const send = (chat_id: string, sign: string) => tgCall("sendMessage", {
    chat_id, text: body + sign, link_preview_options: { is_disabled: true },
    reply_markup: { inline_keyboard: [[{ text: "📖 Batafsil · 원문", url: n.url }], ...(cta ? [[cta]] : [])] },
  }) as Promise<{ ok: boolean; description?: string; result?: { message_id?: number } }>;
  const signOf = (m: Mirror) => (m.only === "consult" ? `\n\n🎓 STORY CONSULTING — ${m.chat}` : `\n\n🇰🇷 ${m.chat} — TOPIK · Koreys tili`);
  const only = consultOnly(n);
  const targets = NEWS_MIRRORS.filter((m) => (m.only === "consult" ? toConsulting(n) : !only));
  const first = only ? targets.shift() : null;
  if (only && !first) return { ok: false, error: "컨설팅 채널 설정이 없어요" };
  const r = await send(first ? first.chat : CHANNEL, first ? signOf(first) : SIGN);
  if (!r.ok) return { ok: false, error: r.description ?? "텔레그램 오류" };
  await db().from("news_items").update({ status: "posted", posted_at: new Date().toISOString(), message_id: r.result?.message_id ?? null }).eq("id", n.id);
  const fails: string[] = [];
  for (const m of targets) {
    const mr = await send(m.chat, signOf(m));
    if (!mr.ok) fails.push(`${m.chat}: ${mr.description ?? "오류"}`);
  }
  if (fails.length) await logEvent(null, "news", String(n.id), `함께 올릴 채널 실패 — ${fails.join(" · ")}`);
  return { ok: true, mirror: fails.length ? `⚠️ ${fails.join(" · ")} — 수업 봇(@storykorean_bot)을 그 채널 관리자로 넣어 주세요` : undefined };
}

// 종류 (2026-12-15 대표 개편: 기사 말고 '요즘 소식' — 학생 관심사 중심)
// trend 요즘 한국 · job 알바·일자리 · visa 비자·출입국 · kpop K-POP·K드라마(12-16) · kfun 가벼운 한국 문화(12-16) · topik · study
// (love·korea·kculture·culture = 예전 초안 호환용)
export const NEWS_ICON: Record<string, string> = { trend: "🔥", job: "💼", visa: "🛂", kpop: "🎤", kfun: "🍜", love: "💕", topik: "📝", study: "🎓", korea: "🇰🇷", kculture: "🎬", culture: "🎬" };

async function lastPostedKind(): Promise<string | null> {
  const { data } = await db().from("news_items").select("kind").eq("status", "posted").order("posted_at", { ascending: false }).limit(1).maybeSingle();
  return (data?.kind as string | null) ?? null;
}

// 예약 실행(하루 2번): 승인된 소식 중 가장 오래된 것 1개 — 바로 전 글과 같은 종류면 다른 종류를 먼저 (연달아 같은 종류 안 올라가게)
export async function postNextApproved(): Promise<string> {
  const { data: list } = await db().from("news_items").select(NEWS_COLS).eq("status", "approved").order("created_at").order("id").limit(30);
  const items = (list ?? []) as NewsItem[];
  if (!items.length) return "승인된 소식이 없어요";
  const last = await lastPostedKind();
  const data = items.find((n) => n.kind !== last) ?? items[0];
  const r = await postNews(data);
  await logEvent(null, "news", String(data.id), r.ok ? "소식 올림" : `소식 올리기 실패: ${r.error}`);
  return r.ok ? `소식 올림(#${data.id})${r.mirror ? ` ${r.mirror}` : ""}` : `실패: ${r.error}`;
}
