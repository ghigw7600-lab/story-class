import Link from "next/link";
import { requireOwner } from "@/lib/session";
import { db } from "@/lib/db";
import { DAILY_COLS, KIND_KO, kstToday, type DailyLesson } from "@/lib/daily";
import { lessonSeconds } from "@/lib/lesson";
import AdminTop from "../AdminTop";
import { approveLesson, unapproveLesson, skipLesson, importLesson, postNow, setGroup, setContact } from "./actions";
import { directContact } from "@/lib/questions";

// 📘 매일 수업 — 원장 검수 (2026-12-10)
// 전 주 금요일: 제작 도구로 만든 5일치를 올림 → 각 날 [미리보기]로 강의·문제·단어 확인 → [✔ 승인] → 그날 19:00 KST 자동 업로드
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const ST: Record<string, [string, string]> = {
  draft: ["검수 전", "check"], approved: ["승인 · 19시 대기", "ok"], posted: ["올림", ""], skipped: ["건너뜀", "bad"],
};
const WD = ["일", "월", "화", "수", "목", "금", "토"];
const dayKo = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))} (${WD[new Date(`${d}T00:00:00Z`).getUTCDay()]})`;
const MSG: Record<string, string> = {
  imported: "올렸어요 — 미리보기로 확인한 뒤 [✔ 승인]을 눌러 주세요.", approved: "승인했어요 — 그날 저녁 7시(한국)에 자동으로 올라가요.",
  draft: "승인을 취소했어요.", skipped: "이 날은 건너뛰어요.", group: "반 그룹방을 저장했어요.", contact: "질문 받는 개인 계정을 저장했어요.",
};

export default async function LessonsAdmin({ searchParams }: { searchParams: Promise<{ m?: string; e?: string; raw?: string }> }) {
  await requireOwner();
  const { m, e, raw } = await searchParams;
  const today = kstToday();
  const sb = db();
  const [{ data, error }, { data: classes }, contact] = await Promise.all([
    sb.from("daily_lessons").select(DAILY_COLS).gte("publish_date", new Date(Date.now() - 7 * 86400_000).toISOString().slice(0, 10)).order("publish_date").limit(30),
    sb.from("classes").select("id, name, status, group_chat_id, group_link").in("status", ["open", "running"]).order("created_at"),
    directContact(),
  ]);
  const list = (data ?? []) as DailyLesson[];
  const todays = list.find((d) => d.publish_date === today);

  return (
    <>
      <AdminTop />
      <div className="wrap">
        <h1>📘 매일 수업 — 원장 검수</h1>
        <p className="muted">매일 저녁 7시(한국)에 <b>승인된</b> 수업만 수강생 1:1 대화방과 반 비공개 그룹으로 올라가요. 검수 전이면 안 올라가고 매니저 봇으로 알려요.</p>
        {m && <div className="notice ok">{raw ? decodeURIComponent(m) : MSG[m] ?? m}</div>}
        {e && <div className="notice">{decodeURIComponent(e)}</div>}
        {error && <div className="notice">수업 표가 아직 없어요 — Supabase SQL Editor에서 <b>0014_storytopik.sql</b>을 실행해 주세요.</div>}

        {todays?.status === "approved" && (
          <form action={postNow} className="card row">
            <span className="grow">오늘({dayKo(today)}) 수업이 승인돼 있어요. 19시를 기다리지 않고 바로 올릴 수도 있어요.</span>
            <button className="btn">지금 올리기</button>
          </form>
        )}

        <h2>이번 주·다음 주</h2>
        {list.length === 0 && !error && <p className="muted">아직 올린 수업이 없어요. 아래 [수업 올리기]로 제작 도구가 만든 파일을 올려 주세요.</p>}
        {list.map((d) => {
          const [label, cls] = ST[d.status] ?? [d.status, ""];
          const sec = d.lesson ? Math.round(lessonSeconds(d.lesson)) : 0;
          return (
            <form key={d.id} className="card">
              <input type="hidden" name="id" value={d.id} />
              <div className="row">
                <b>{dayKo(d.publish_date)}</b>
                <span className="badge">{KIND_KO[d.kind] ?? d.kind}</span>
                <span className={`badge ${cls}`}>{label}</span>
                {d.publish_date === today && <span className="badge check">오늘</span>}
              </div>
              <p style={{ margin: "6px 0 2px" }}><b>{d.title_ko}</b></p>
              {d.title_uz && <p className="muted" style={{ margin: 0 }}>{d.title_uz}</p>}
              <p className="muted" style={{ margin: "6px 0 8px" }}>
                강의 {d.lesson ? `${d.lesson.chapters.length}챕터 · ${Math.floor(sec / 60)}분 ${sec % 60}초` : "없음"} · 문제 {d.questions.length}개 · 단어 {d.words.length}개
                {d.questions.length !== 10 && d.kind !== "live" ? " ⚠️ 문제가 10개가 아니에요" : ""}{d.words.length !== 5 && d.kind !== "test" && d.kind !== "live" ? " ⚠️ 단어가 5개가 아니에요" : ""}
                {d.post_note ? ` · ${d.post_note}` : ""}
              </p>
              <div className="row">
                <Link className="btn" href={`/lesson/${d.id}`}>👀 미리보기</Link>
                <span className="grow" />
                {d.status === "draft" && <button className="btn" formAction={skipLesson}>건너뛰기</button>}
                {(d.status === "approved" || d.status === "skipped") && <button className="btn" formAction={unapproveLesson}>승인 취소</button>}
                {(d.status === "draft" || d.status === "skipped") && <button className="btn primary" formAction={approveLesson}>✔ 승인</button>}
              </div>
            </form>
          );
        })}

        <h2>수업 올리기</h2>
        <form action={importLesson} className="card">
          <p className="muted" style={{ marginTop: 0 }}>제작 도구가 만든 <b>하루 묶음 JSON</b>과 <b>챕터 음성(mp3)</b>을 함께 골라 주세요. 같은 날짜가 있으면 바꿔 넣고 &lsquo;검수 전&rsquo;으로 돌아가요.</p>
          <label>하루 묶음 (JSON)<input className="input" type="file" name="pack" accept="application/json,.json" required /></label>
          <label>챕터 음성 (mp3, 여러 개 — 파일 이름 순서 = 챕터 순서)<input className="input" type="file" name="audio" accept="audio/mpeg,.mp3" multiple /></label>
          <button className="btn primary">올리기 (검수 전으로)</button>
        </form>

        <h2 id="contact">학생 질문 받는 곳</h2>
        <p className="muted">봇이 대신 전달하지 않아요. 학생은 <b>반 그룹방</b>에서 묻고, 그룹에서 묻기 어려운 건 <b>원장님 개인 계정</b>으로 바로 1:1로 보내요. 봇의 [❓ 질문하기]·매일 수업 글·수업 화면에 이 두 버튼이 나와요.</p>
        <form action={setContact} className="card row">
          <span className="grow">원장님 개인 텔레그램 아이디</span>
          <input className="input" name="direct_contact" defaultValue={contact} placeholder="@아이디" style={{ maxWidth: 220 }} />
          <button className="btn">저장</button>
        </form>

        <h2>반 비공개 그룹방</h2>
        <p className="muted">매일 수업은 메인 그룹이 아니라 반별 비공개 그룹방에도 올라가요. 그룹에 봇(@storykorean_bot)을 관리자로 넣고 그룹 번호(-100으로 시작)를, 학생이 들어올 초대 링크(https://t.me/+…)를 적어 주세요.</p>
        {(classes ?? []).length === 0 && <p className="muted">모집 중·수업 중인 반이 없어요.</p>}
        {(classes ?? []).map((c) => (
          <form key={c.id} action={setGroup} className="card row">
            <input type="hidden" name="class_id" value={c.id} />
            <b className="grow">{c.name}</b>
            <input className="input" name="group_chat_id" defaultValue={c.group_chat_id ?? ""} placeholder="-1001234567890" style={{ maxWidth: 180 }} inputMode="numeric" aria-label="그룹 번호" />
            <input className="input" name="group_link" defaultValue={c.group_link ?? ""} placeholder="https://t.me/+초대링크" style={{ maxWidth: 240 }} aria-label="초대 링크" />
            <button className="btn">저장</button>
          </form>
        ))}
      </div>
    </>
  );
}
