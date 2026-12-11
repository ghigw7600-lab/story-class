"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db, logEvent } from "@/lib/db";
import { requireOwner } from "@/lib/session";
import { origin } from "@/lib/origin";
import { setSetting } from "@/lib/settings";
import { postDaily, KIND_BY_DAY, type Question, type WordItem } from "@/lib/daily";
import type { Lesson } from "@/lib/lesson";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const back = (q: string) => { revalidatePath("/admin/lessons"); redirect(`/admin/lessons?${q}`); };
const KINDS = ["grammar", "listening", "particles", "reading", "writing", "test", "live"];

// 제작 도구가 만든 하루 묶음(JSON) + 챕터 음성(mp3)을 올림 → 같은 날짜가 있으면 덮어씀(검수 전으로 돌아감)
// JSON: { publish_date, kind?, title_ko, title_uz?, lesson?, questions[10], words[5] } · 음성 파일 이름 순서 = 챕터 순서
export async function importLesson(f: FormData) {
  const me = await requireOwner();
  const file = f.get("pack");
  if (!(file instanceof File) || !file.size) back("e=" + encodeURIComponent("JSON 파일을 골라 주세요"));
  let pack: { publish_date?: string; kind?: string; title_ko?: string; title_uz?: string; voice?: string; lesson?: Lesson; questions?: Question[]; words?: WordItem[] };
  try { pack = JSON.parse(await (file as File).text()); } catch { return back("e=" + encodeURIComponent("JSON 형식이 아니에요")); }
  // 강사 목소리는 매일 같아야 함 → 시험용(윈도우) 음성으로 만든 묶음은 받지 않음 (2026-12-11)
  if (pack.lesson && pack.voice && pack.voice !== "azure") back("e=" + encodeURIComponent("시험용(윈도우) 음성으로 만든 묶음이에요. 강사 목소리가 달라지니 --음성 azure 로 다시 만들어 올려 주세요."));
  const date = pack.publish_date ?? "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) back("e=" + encodeURIComponent("publish_date(YYYY-MM-DD)가 없어요"));
  if (!pack.title_ko) back("e=" + encodeURIComponent("title_ko(강의 제목)가 없어요"));
  const questions = (pack.questions ?? []).filter((q) => q && q.q && Array.isArray(q.choices) && Number.isInteger(q.answer));
  const words = (pack.words ?? []).filter((w) => w && w.ko && w.uz);

  // 음성 올리기 → 강의 챕터 audio 를 저장소 주소로
  const lesson = pack.lesson ?? null;
  // 파일 이름: ch1.mp3… = 강의 챕터 / q3.mp3… = 듣기 문제 음성
  const allAudio = f.getAll("audio").filter((x): x is File => x instanceof File && x.size > 0);
  const qAudio = new Map(allAudio.filter((x) => /^q\d+\.mp3$/i.test(x.name)).map((x) => [x.name.toLowerCase(), x]));
  const audios = allAudio.filter((x) => !qAudio.has(x.name.toLowerCase())).sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }));
  if (lesson && !audios.length) back("e=" + encodeURIComponent(`강의 음성 mp3 ${lesson.chapters.length}개를 함께 골라 주세요`));
  if (lesson && audios.length) {
    if (audios.length !== lesson.chapters.length) back("e=" + encodeURIComponent(`음성 ${audios.length}개 · 챕터 ${lesson.chapters.length}개 — 개수가 달라요`));
    const sb = db().storage.from("lessons");
    const stamp = Date.now().toString(36); // 바꿔 올리면 새 주소 (옛 음성이 캐시에 남지 않게)
    for (let i = 0; i < audios.length; i++) {
      const path = `${date}/${stamp}-ch${i + 1}.mp3`;
      const up = await sb.upload(path, audios[i], { contentType: "audio/mpeg", upsert: true });
      if (up.error) back("e=" + encodeURIComponent(`음성 올리기 실패: ${up.error.message} (0014 SQL 실행했는지 확인)`));
      lesson.chapters[i].audio = sb.getPublicUrl(path).data.publicUrl;
    }
  }
  if (lesson) lesson.id = `daily-${date}`;
  // 듣기 문제 음성
  const needQ = questions.filter((q) => q.audio && !/^https?:/.test(q.audio));
  if (needQ.length) {
    const sb = db().storage.from("lessons");
    const stamp = Date.now().toString(36);
    for (const q of needQ) {
      const fq = qAudio.get(q.audio!.toLowerCase());
      if (!fq) back("e=" + encodeURIComponent(`듣기 문제 음성 ${q.audio} 을(를) 함께 골라 주세요`));
      const path = `${date}/${stamp}-${q.audio}`;
      const up = await sb.upload(path, fq!, { contentType: "audio/mpeg", upsert: true });
      if (up.error) back("e=" + encodeURIComponent(`듣기 음성 올리기 실패: ${up.error.message}`));
      q.audio = sb.getPublicUrl(path).data.publicUrl;
    }
  }
  const dow = new Date(`${date}T00:00:00Z`).getUTCDay();
  const kind = KINDS.includes(pack.kind ?? "") ? pack.kind! : KIND_BY_DAY[dow] || "grammar";
  const { error } = await db().from("daily_lessons").upsert({
    publish_date: date, kind, title_ko: pack.title_ko!.slice(0, 200), title_uz: pack.title_uz?.slice(0, 300) ?? null,
    lesson, questions, words, status: "draft", reviewed_by: null, reviewed_at: null, updated_at: new Date().toISOString(),
  }, { onConflict: "publish_date" });
  if (error) back("e=" + encodeURIComponent(`저장 실패: ${error.message} (0014 SQL 실행했는지 확인)`));
  await logEvent(me.tg_id, "daily", date, `수업 올림(검수 전): ${pack.title_ko} · 문제 ${questions.length} · 단어 ${words.length}`);
  back(`m=imported&d=${date}`);
}

async function setStatus(f: FormData, status: "draft" | "approved" | "skipped", from: string[], m: string) {
  const me = await requireOwner();
  const id = Number(str(f, "id"));
  const patch = status === "approved" ? { status, reviewed_by: me.tg_id, reviewed_at: new Date().toISOString() } : { status };
  await db().from("daily_lessons").update(patch).eq("id", id).in("status", from);
  await logEvent(me.tg_id, "daily", String(id), m);
  back(`m=${status}`);
}
export const approveLesson = async (f: FormData) => setStatus(f, "approved", ["draft", "skipped"], "원장 검수 승인");
export const unapproveLesson = async (f: FormData) => setStatus(f, "draft", ["approved", "skipped"], "승인 취소");
export const skipLesson = async (f: FormData) => setStatus(f, "skipped", ["draft", "approved"], "건너뜀");

// 오늘 것만: 19시를 기다리지 않고 지금 올리기 (승인된 것만)
export async function postNow() {
  const me = await requireOwner();
  const r = await postDaily(await origin());
  await logEvent(me.tg_id, "daily", "now", r.join(" / "));
  back("m=" + encodeURIComponent(r.join(" / ")).slice(0, 300) + "&raw=1");
}

// 반 비공개 그룹 번호 (그룹에 봇을 관리자로 넣은 뒤, -100… 으로 시작하는 번호)

// 연락처·그룹방은 설정 화면으로 옮김 (2026-12-11)
const toSettings = (q: string) => { revalidatePath("/admin/settings"); redirect(`/admin/settings?${q}`); };

export async function setGroup(f: FormData) {
  await requireOwner();
  const id = str(f, "class_id");
  const g = str(f, "group_chat_id");
  const link = str(f, "group_link");
  if (g && !/^-\d{5,20}$/.test(g)) toSettings("e=" + encodeURIComponent("그룹 번호는 -100으로 시작하는 숫자예요"));
  if (link && !/^https:\/\/t\.me\/\S+$/.test(link)) toSettings("e=" + encodeURIComponent("초대 링크는 https://t.me/ 로 시작해요"));
  await db().from("classes").update({ group_chat_id: g ? Number(g) : null, group_link: link || null }).eq("id", id);
  toSettings("m=group");
}

// 학생이 1:1로 질문할 원장 개인 텔레그램 아이디 (봇이 대신 전달하지 않음)
export async function setContact(f: FormData) {
  const me = await requireOwner();
  const u = str(f, "direct_contact").replace(/^@/, "").replace(/^https:\/\/t\.me\//, "");
  if (u && !/^[A-Za-z0-9_]{5,32}$/.test(u)) toSettings("e=" + encodeURIComponent("텔레그램 아이디는 영문·숫자·_ 5~32자예요"));
  await setSetting("direct_contact", u);
  await logEvent(me.tg_id, "settings", "direct_contact", u || "(비움)");
  toSettings("m=contact");
}

// 수강 신청 전 수준 테스트 필수 켜기/끄기 (2026-12-11 대표 — 반응 보고 바꿀 수 있게)
export async function setLevelRequired(f: FormData) {
  await requireOwner();
  const on = str(f, "on") === "on";
  await setSetting("level_required", on ? "on" : "off");
  toSettings(on ? "m=lv_on" : "m=lv_off");
}
