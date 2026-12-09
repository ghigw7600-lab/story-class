import "server-only";
import { db } from "./db";
import { CHANNEL } from "./channel";

// 채널 글 → 봇 자료실 자동 연결 (2026-12-03, 대표 "자료가 꾸준히 쌓이게, 채널 글과 연계")
// 채널에 올라간 학습 글을 자료실에 '채널 글 링크'(file_type link)로 넣음 → 봇 📚 Materiallar에서 분류별로 다시 찾아봄.
// cron이 돌 때마다 마지막에 한 번 (중복은 source unique로 막음). 처음 돌 때 지난 글도 한꺼번에 들어감.
// 넣는 것: 표현 카드 · 팁 · 쓰기 연습 · 기출 1문제 · 퀴즈 · 재미(K-pop·드라마·실제 한국어·속담)
// 안 넣는 것: 참여 질문 · 투표 · 밸런스 게임 · 메뉴판 챌린지 (지나면 의미 없는 글)

const postUrl = (id: number) => `https://t.me/${CHANNEL.replace(/^@/, "")}/${id}`;
const short = (s: string | null | undefined, n = 60) => {
  const t = (s ?? "").replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
};
const day = (iso: string | null) => (iso ? iso.slice(5, 10).split("-").reverse().join(".") : "");

type Row = { source: string; category: string; title: string; description: string | null; url: string; created_at?: string };
type C = { id: number; kind: string; tag: string | null; expr_ko: string | null; meaning_uz: string | null; body_ko: string | null; body_uz: string | null; question: string | null; message_id: number | null; posted_at: string | null };

const TIP_CAT: Record<string, string> = { grammar: "words", word: "words", tip: "guide", mistake: "words", topikinfo: "guide", korea: "guide", study: "guide" };
const TIP_HEAD: Record<string, string> = { grammar: "📗 Grammatika", word: "📘 So‘z", tip: "🎯 TOPIK maslahat", mistake: "🧯 Xato", topikinfo: "📋 TOPIK", korea: "🇰🇷 Koreya", study: "🎓 O‘qish" };
const FUN_HEAD: Record<string, string> = { kpop: "🎵 K-pop", drama: "🎬 Drama", real: "😎 Hayotda", proverb: "📜 Maqol" };
const PAST_KIND: Record<string, string> = { listening: "듣기", reading: "읽기", writing: "쓰기" };

function fromCard(c: C): Row | null {
  if (!c.message_id) return null;
  const base = { source: `card:${c.id}`, url: postUrl(c.message_id), created_at: c.posted_at ?? undefined };
  switch (c.kind) {
    case "expression":
      return { ...base, category: "words", title: `🌅 ${short(c.expr_ko, 30)} — ${short(c.meaning_uz, 40)}`, description: "Bugungi ibora · kanaldagi karta" };
    case "tip":
      return { ...base, category: TIP_CAT[c.tag ?? "tip"] ?? "words", title: `${TIP_HEAD[c.tag ?? "tip"] ?? "💡"}: ${short(c.body_ko || c.body_uz, 50)}`, description: short(c.body_uz, 200) || null };
    case "writing":
      return { ...base, category: "writing", title: `✍️ ${c.tag ?? "51"}번 yozish mashqi · ${day(c.posted_at)}`, description: "Savol + izohlardagi javoblar + namuna javob (javob xabari)" };
    case "past":
      return { ...base, category: "tests", title: `📝 ${short(c.question, 50) || "TOPIK savol"}${c.tag ? ` · ${PAST_KIND[c.tag] ?? ""}` : ""}`, description: "TOPIK savoli + yechim (Manba: NIIED)" };
    case "fun":
      if (!FUN_HEAD[c.tag ?? ""]) return null;
      return { ...base, category: "words", title: `${FUN_HEAD[c.tag!]}: ${short(c.expr_ko || c.question || c.body_ko, 50)}`, description: short(c.meaning_uz || c.body_uz, 200) || null };
    default:
      return null;
  }
}

export async function syncLibrary(): Promise<string> {
  const sb = db();
  const { data: have, error } = await sb.from("library_items").select("source").not("source", "is", null);
  if (error) return "자료실 연결: 0012 SQL 실행 필요";
  const seen = new Set((have ?? []).map((r) => r.source as string));

  const [{ data: cards }, { data: quiz }] = await Promise.all([
    sb.from("daily_cards").select("id,kind,tag,expr_ko,meaning_uz,body_ko,body_uz,question,message_id,posted_at")
      .in("kind", ["expression", "tip", "writing", "past", "fun"]).not("message_id", "is", null).order("posted_at").limit(1000),
    sb.from("channel_posts").select("id,source,level,question,poll_message_id,passage_message_id,posted_at")
      .not("poll_message_id", "is", null).order("posted_at").limit(1000),
  ]);
  const rows: Row[] = [];
  for (const c of (cards ?? []) as C[]) {
    const r = fromCard(c);
    if (r && !seen.has(r.source)) rows.push(r);
  }
  for (const q of quiz ?? []) {
    const src = `quiz:${q.id}`;
    if (seen.has(src)) continue;
    const mid = (q.passage_message_id ?? q.poll_message_id) as number;
    rows.push({ source: src, category: "tests", url: postUrl(mid), created_at: q.posted_at ?? undefined,
      title: `❓ ${q.level ? `${q.level} · ` : ""}${short(q.question, 50)}`, description: q.source ? `Viktorina · ${q.source}` : "Viktorina — javobni bosing, darhol tekshiring" });
  }
  if (!rows.length) return "자료실 연결: 새 글 없음";
  const ins = rows.map((r) => ({ category: r.category, title: r.title.slice(0, 120), description: r.description, file_type: "link", url: r.url, source: r.source, ...(r.created_at ? { created_at: r.created_at } : {}) }));
  const { error: e2 } = await sb.from("library_items").upsert(ins, { onConflict: "source", ignoreDuplicates: true });
  return e2 ? `자료실 연결 실패: ${e2.message}` : `자료실에 채널 글 ${rows.length}개 추가`;
}
