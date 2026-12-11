import "server-only";
import { db, logEvent } from "./db";
import { tgCall } from "./tg";
import { getSetting, setSetting } from "./settings";
import { CHANNEL, SIGN, postQuizPoll, type ChannelPost } from "./channel";
import banmyeon from "../../content/campaigns/banmyeon.json";

// 릴스 캠페인 (2026-12-11, 대표 "미리 만들어서 봇에 넣어 두고, 릴스 올렸다고 하면 그때 같이 올라가게")
// 콘텐츠는 content/campaigns/<id>.json 에 미리 넣어 두고, 대표가 수업 봇(@storykorean_bot) /reel → [▶ 시작]을 누르면 일정이 잡힘:
//   시작 즉시 = 학생용 PDF(채널 + 봇 자료실) → 다음 날 12시 = 릴스 퀴즈 정답(PDF 글에 답장)
//   → 그다음 날부터 일요일 빼고 4일 동안 16시 = 연습문제 퀴즈 1개씩 → 그다음 날 20시 = 다음 문법 예고  (시간 = 타슈켄트)
// 진행 상태 = settings "camp:<id>" (JSON). 예약 실행(tick)마다 시간 된 단계만 올림. SQL 필요 없음.

type Quiz = { level: string; source: string; question: string; options: string[]; correct: number; explain_short: string; explain_full: string };
export type Campaign = {
  id: string; title_ko: string;
  pdf: { path: string; library_title: string; caption: string };
  answer: { text: string };
  quizzes: Quiz[];
  preview: { text: string };
};
type Step = { key: string; label: string; at: string; done?: string; msg?: number | null; err?: string };
type State = { id: string; started_at: string; status: "running" | "done" | "cancelled"; steps: Step[] };

export const CAMPAIGNS: Campaign[] = [banmyeon as Campaign];
export const getCampaign = (id: string) => CAMPAIGNS.find((c) => c.id === id);

const H = 3600_000;
const TASH = 5 * H; // 타슈켄트 = UTC+5
// 타슈켄트 날짜(자정 UTC 기준 ms) + 타슈켄트 시각 → 실제 UTC 시각
const tashAt = (tashDay: number, hour: number) => new Date(tashDay + hour * H - TASH);
const nextNonSunday = (tashDay: number) => {
  let d = tashDay + 24 * H;
  while (new Date(d).getUTCDay() === 0) d += 24 * H; // 일요일 = 주간 정답·재미 날이라 피함
  return d;
};

// [▶ 시작] 시점 기준 일정 만들기
export function planSteps(c: Campaign, now = Date.now()): Step[] {
  const t = new Date(now + TASH);
  const today = Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate());
  const steps: Step[] = [{ key: "pdf", label: "📗 PDF + 소개 글", at: new Date(now).toISOString() }];
  const answerDay = today + 24 * H;
  steps.push({ key: "answer", label: "✅ 릴스 퀴즈 정답", at: tashAt(answerDay, 12).toISOString() });
  let d = answerDay;
  c.quizzes.forEach((_, i) => {
    d = nextNonSunday(d);
    steps.push({ key: `quiz${i}`, label: `🎯 연습문제 ${i + 1}`, at: tashAt(d, 16).toISOString() });
  });
  d = nextNonSunday(d);
  steps.push({ key: "preview", label: "👀 다음 문법 예고", at: tashAt(d, 20).toISOString() });
  return steps;
}

export async function getState(id: string): Promise<State | null> {
  const raw = await getSetting(`camp:${id}`);
  if (!raw || raw === "-") return null;
  try { return JSON.parse(raw) as State; } catch { return null; }
}
const saveState = (s: State) => setSetting(`camp:${s.id}`, JSON.stringify(s));

const WD = ["일", "월", "화", "수", "목", "금", "토"];
// 한국 시각으로 보여 줌 (대표용)
export const kst = (iso: string) => {
  const d = new Date(Date.parse(iso) + 9 * H);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}(${WD[d.getUTCDay()]}) ${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
};

export async function startCampaign(id: string, actor: number): Promise<State | string> {
  const c = getCampaign(id);
  if (!c) return "없는 캠페인이에요";
  const cur = await getState(id);
  if (cur && cur.status === "running") return "이미 시작했어요";
  if (cur && cur.status === "done") return "이미 끝난 캠페인이에요";
  const s: State = { id, started_at: new Date().toISOString(), status: "running", steps: planSteps(c) };
  await saveState(s);
  await logEvent(actor, "campaign", id, "시작");
  return s;
}

export async function cancelCampaign(id: string, actor: number): Promise<State | null> {
  const s = await getState(id);
  if (!s || s.status !== "running") return s;
  s.status = "cancelled";
  await saveState(s);
  await logEvent(actor, "campaign", id, "남은 단계 취소");
  return s;
}

type TgRes = { ok: boolean; description?: string; result?: { message_id?: number; document?: { file_id?: string } } };

async function runStep(c: Campaign, st: State, step: Step, origin: string): Promise<{ ok: boolean; msg?: number | null; err?: string }> {
  const pdfMsg = st.steps.find((x) => x.key === "pdf")?.msg ?? null;
  const reply = (mid: number | null) => (mid ? { reply_parameters: { message_id: mid, allow_sending_without_reply: true } } : {});
  if (step.key === "pdf") {
    if (!origin) return { ok: false, err: "사이트 주소를 몰라서 PDF를 못 보냈어요" };
    const r = (await tgCall("sendDocument", { chat_id: CHANNEL, document: `${origin}${encodeURI(c.pdf.path)}`, caption: (c.pdf.caption + SIGN).slice(0, 1024) })) as TgRes;
    if (!r.ok) return { ok: false, err: r.description ?? "PDF 실패" };
    const fileId = r.result?.document?.file_id;
    const mid = r.result?.message_id ?? null;
    // 봇 자료실에도 (파일로 바로 받게)
    if (fileId) {
      await db().from("library_items").upsert({
        category: "words", title: c.pdf.library_title.slice(0, 120), description: "Grammatika PDF · tushuntirish, misollar, mashqlar, javoblar",
        file_type: "document", file_id: fileId, source: `camp:${c.id}`,
      }, { onConflict: "source", ignoreDuplicates: true });
    }
    return { ok: true, msg: mid };
  }
  if (step.key === "answer" || step.key === "preview") {
    const text = (step.key === "answer" ? c.answer.text : c.preview.text) + SIGN;
    const r = (await tgCall("sendMessage", { chat_id: CHANNEL, text, link_preview_options: { is_disabled: true }, ...(step.key === "answer" ? reply(pdfMsg) : {}) })) as TgRes;
    return r.ok ? { ok: true, msg: r.result?.message_id ?? null } : { ok: false, err: r.description ?? "실패" };
  }
  const i = Number(step.key.replace("quiz", ""));
  const q = c.quizzes[i];
  if (!q) return { ok: false, err: "문제가 없어요" };
  const post: ChannelPost = {
    id: 0, source: q.source, level: q.level, passage: null, question: q.question, options: q.options, correct: q.correct,
    explain_short: q.explain_short, explain_full: q.explain_full, sort: 2000, status: "queued",
    poll_message_id: null, posted_at: null, answered_at: null, created_at: new Date().toISOString(),
  };
  const r = await postQuizPoll(post, { icon: "🎯", quiet: false });
  return r.ok ? { ok: true, msg: r.messageId } : { ok: false, err: r.error };
}

// 예약 실행(tick)마다 + [▶ 시작] 직후: 시간 된 단계만 올림. 한 번 실패한 단계는 다음 실행 때 다시 시도(3번까지).
export async function runCampaigns(origin: string): Promise<string | null> {
  const out: string[] = [];
  for (const c of CAMPAIGNS) {
    const st = await getState(c.id);
    if (!st || st.status !== "running") continue;
    for (const step of st.steps) {
      if (step.done || Date.parse(step.at) > Date.now() + 5 * 60_000) continue;
      const tries = Number(step.err?.match(/^\((\d)\)/)?.[1] ?? 0);
      if (tries >= 3) continue;
      step.done = "working"; // 같은 단계가 두 번 올라가지 않게 먼저 표시
      await saveState(st);
      const r = await runStep(c, st, step, origin).catch((e) => ({ ok: false, err: String(e).slice(0, 120), msg: null }));
      if (r.ok) { step.done = new Date().toISOString(); step.msg = r.msg ?? null; delete step.err; out.push(`${c.id} ${step.label}`); }
      else { delete step.done; step.err = `(${tries + 1}) ${r.err ?? ""}`; out.push(`${c.id} ${step.label} 실패: ${r.err}`); }
      await saveState(st);
      await logEvent(null, "campaign", c.id, `${step.label} ${r.ok ? "올림" : `실패 ${r.err}`}`);
    }
    if (st.steps.every((s) => s.done && s.done !== "working")) { st.status = "done"; await saveState(st); }
  }
  return out.length ? `캠페인: ${out.join(" · ")}` : null;
}

// 수업 봇 대표 카드 글 (매니저 봇은 소식·재미·일자리 등 전용이라 여기엔 안 넣음 — 2026-12-11 대표)
export async function campaignCard(id: string): Promise<{ text: string; kb: unknown }> {
  const c = getCampaign(id)!;
  const st = await getState(id);
  const steps = st?.steps ?? planSteps(c);
  const mark = (s: Step) => (s.done && s.done !== "working" ? "✅" : s.err ? "⚠️" : st?.status === "cancelled" ? "✖️" : "⏳");
  const head = !st ? "⏸ 대기 중 — 릴스를 올린 뒤 [▶ 시작]을 눌러 주세요.\n지금 누르면 이렇게 올라가요 (한국 시각):"
    : st.status === "running" ? "▶ 진행 중 (한국 시각)" : st.status === "done" ? "🏁 끝났어요" : "✖️ 취소했어요";
  const lines = steps.map((s) => `${mark(s)} ${s.key === "pdf" && !st ? "누르는 즉시" : kst(s.at)} · ${s.label}${s.err ? ` — ${s.err}` : ""}`);
  const kb = !st ? { inline_keyboard: [[{ text: "▶ 릴스 올렸어요 · 시작", callback_data: `camp:${id}:go` }]] }
    : st.status === "running" ? { inline_keyboard: [[{ text: "🔄 새로고침", callback_data: `camp:${id}:r` }, { text: "✖️ 남은 것 취소", callback_data: `camp:${id}:x` }]] }
    : undefined;
  return {
    text: [`🎬 릴스 캠페인 · ${c.title_ko}`, "", head, ...lines, "", "올라가는 곳: @storytopik 채널 (PDF는 봇 자료실에도). 인스타 릴스 업로드·고정 댓글은 따로 해 주세요."].join("\n"),
    kb,
  };
}
