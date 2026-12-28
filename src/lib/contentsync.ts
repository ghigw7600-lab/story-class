import "server-only";
import { db, logEvent } from "./db";
import { OWNER_IDS } from "./env";
import { getSetting, setSetting } from "./settings";
import { tgCall } from "./tg";
import r1 from "../../content/r1.json";
import r2 from "../../content/r2.json";

// 저장소의 content/*.json → 창고(DB)에 자동으로 넣기 (2026-12-09 리부트)
// 예전엔 대표가 SQL을 붙여 넣었지만, 이제 배포만 되면 다음 예약 실행 때 한 번 들어감.
// 한 묶음은 settings "content:<id>" 로 한 번만. 중간에 실패해도 다시 돌면 빠진 것만 들어감(중복 없음).
// 새 묶음 = content/r2.json 을 만들고 아래 BATCHES에 추가 (sort 번호·asset_key가 겹치지 않게).

export type QuizSeed = { sort: number; source: string; level: string; passage: string | null; question: string; options: string[]; correct: number; explain_short: string; explain_full: string | null };
export type ListenSeed = QuizSeed & { key: string; script: string };
type CardSeed = { kind: string; tag: string; asset_key: string; sort: number; status: string; [k: string]: unknown };
type NewsSeed = { url: string; source_name: string; kind: string; cta: string; title_ko: string; summary_ko: string; title_uz: string; body_uz: string };
type Batch = {
  id: string; quizzes: QuizSeed[]; listening: ListenSeed[]; cards: CardSeed[]; news: NewsSeed[];
  old?: { skip: number[]; fix: Record<string, Record<string, unknown>>; level: Record<string, number[]> };
};
const BATCHES = [r1 as unknown as Batch, r2 as unknown as Batch];
export const LISTENING: ListenSeed[] = BATCHES.flatMap((b) => b.listening);

const OLD_SOURCE = "STORY Korean 연습문제"; // 11월에 SQL로 넣은 문제들

async function apply(b: Batch): Promise<string> {
  const sb = db();
  // ① 퀴즈: sort 번호로 이미 들어간 것 확인
  const sorts = b.quizzes.map((q) => q.sort);
  const { data: have, error: e1 } = await sb.from("channel_posts").select("sort").in("sort", sorts).like("source", "STORY 연습문제%");
  if (e1) throw new Error(`퀴즈 확인: ${e1.message}`);
  const seen = new Set((have ?? []).map((r) => r.sort as number));
  const quiz = b.quizzes.filter((q) => !seen.has(q.sort));
  if (quiz.length) {
    const { error } = await sb.from("channel_posts").insert(quiz);
    if (error) throw new Error(`퀴즈 넣기: ${error.message}`);
  }
  // ② 카드(오답노트·정보·재미): asset_key unique
  const { error: e2 } = await sb.from("daily_cards").upsert(b.cards, { onConflict: "asset_key", ignoreDuplicates: true });
  if (e2) throw new Error(`카드 넣기: ${e2.message}`);
  // ③ 소식 초안: url unique — 대표가 승인해야 올라감
  if (b.news.length) {
    const { error } = await sb.from("news_items").upsert(b.news.map((n) => ({ ...n, title: n.title_ko, status: "draft" })), { onConflict: "url", ignoreDuplicates: true });
    if (error) throw new Error(`소식 넣기: ${error.message}`);
  }
  // ④ 예전 창고 정리 — 아직 안 올라간 것만
  if (b.old) {
    const old = () => sb.from("channel_posts");
    const r = await old().update({ status: "skipped" }).in("sort", b.old.skip).eq("source", OLD_SOURCE).eq("status", "queued");
    if (r.error) throw new Error(`예전 문제 정리: ${r.error.message}`);
    for (const [sort, patch] of Object.entries(b.old.fix)) await old().update(patch).eq("sort", Number(sort)).eq("source", OLD_SOURCE).eq("status", "queued");
    for (const [level, list] of Object.entries(b.old.level)) await old().update({ level }).in("sort", list).eq("source", OLD_SOURCE).eq("status", "queued");
  }
  return `퀴즈 ${quiz.length} · 카드 ${b.cards.length} · 소식 초안 ${b.news.length}`;
}

// 시험 정보 고치기 — 공식 공고가 나오면 여기에 한 줄 추가 (id마다 한 번만, settings "examfix:<id>")
const EXAM_FIXES: { id: string; name: string; patch: Record<string, unknown> }[] = [
  { id: "ibt18-official", name: "18-TOPIK (IBT)", patch: {
    reg_start: "2026-12-11", reg_end: "2026-12-19", confirmed: true,
    link: "https://topiktashkec.uz/uz/announcing/89",
    note: "공식(타슈켄트 교육원 2026-12-09 공고): 개인 계정 12/11 10:00~12/17 24:00(신청 당일 생성 불가) · 온라인 신청 12/18 19:00~12/19 19:00(자리 차면 마감) · 납부 12/21~25 평일 09~18시 교육원 방문 · 입실 08:30~08:50 · 자리 TOPIK I 574 / II 540 · 응시료 40만/60만 숨",
  } },
];

async function syncExamFixes(): Promise<string[]> {
  const out: string[] = [];
  for (const f of EXAM_FIXES) {
    if (await getSetting(`examfix:${f.id}`)) continue;
    const { data, error } = await db().from("exam_events").update(f.patch).eq("name", f.name).select("id");
    if (error) { out.push(`시험 정보 고치기 실패(${f.id}): ${error.message}`); continue; }
    if (!data?.length) { out.push(`시험 정보 고치기: ${f.name} 없음`); continue; }
    await setSetting(`examfix:${f.id}`, new Date().toISOString());
    await logEvent(null, "content", f.id, `${f.name} 공식 정보 반영`);
    out.push(`${f.name} 공식 정보 반영`);
  }
  return out;
}

// 모든 채널 예약 실행의 맨 처음에 부름. 넣을 게 없으면 설정만 확인하고 끝.
export async function syncContent(origin: string): Promise<string | null> {
  const out: string[] = [];
  try { out.push(...await syncExamFixes()); } catch (e) { out.push(`시험 정보 고치기 실패: ${String(e).slice(0, 120)}`); }
  for (const b of BATCHES) {
    try {
      if (await getSetting(`content:${b.id}`)) continue;
      const r = await apply(b);
      await setSetting(`content:${b.id}`, new Date().toISOString());
      await logEvent(null, "content", b.id, r);
      out.push(`창고 채움(${b.id}): ${r}`);
      await Promise.all(OWNER_IDS.map((id) => tgCall("sendMessage", {
        chat_id: id,
        text: `📦 새 콘텐츠가 창고에 들어갔어요 (${r}).\n\n📰 소식 초안 ${b.news.length}개는 확인하고 [승인]해야 올라가요.\n🎧 듣기 문제는 녹음이 필요해요 — 여기에 /rec 를 보내 주세요.`,
        reply_markup: { inline_keyboard: [[{ text: "📰 소식 확인", web_app: { url: `${origin}/app?to=/admin/news` } }]] },
      })));
    } catch (e) {
      const msg = `창고 채우기 실패(${b.id}): ${String(e).slice(0, 160)}`;
      console.error("[content]", msg);
      await logEvent(null, "content", b.id, msg);
      out.push(msg);
    }
  }
  return out.length ? out.join(" · ") : null;
}
