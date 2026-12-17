import Link from "next/link";
import { requireOwner } from "@/lib/session";
import { db } from "@/lib/db";
import { DAILY_COLS, KIND_KO, kstToday, type DailyLesson } from "@/lib/daily";
import { lessonSeconds } from "@/lib/lesson";
import AdminTop from "../AdminTop";
import LessonUpload from "./LessonUpload";
import { approveLesson, unapproveLesson, skipLesson, postNow } from "./actions";

// 수업 › 매일 수업 — 원장 검수 (2026-12-10, 12-11 개편: 연락처·그룹방은 설정으로)
// 전 주 금요일: 제작 도구로 만든 5일치를 올림 → 각 날 [미리보기]로 강의·문제·단어 확인 → [✔ 승인] → 그날 19:00 KST 자동 업로드
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const ST: Record<string, [string, string]> = {
  draft: ["검수 전", "check"], approved: ["승인 · 19시 대기", "ok"], posted: ["올림", ""], skipped: ["건너뜀", "bad"],
};
const WD = ["일", "월", "화", "수", "목", "금", "토"];
const dayKo = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))} (${WD[new Date(`${d}T00:00:00Z`).getUTCDay()]})`;
const MSG: Record<string, string> = {
  imported: "올렸어요 — 학생 화면으로 확인한 뒤 승인해 주세요.", approved: "승인했어요 — 그날 저녁 7시(한국)에 자동으로 올라가요.",
  draft: "승인을 취소했어요.", skipped: "이 날은 건너뛰어요.",
};

export default async function LessonsAdmin({ searchParams }: { searchParams: Promise<{ m?: string; e?: string; raw?: string }> }) {
  await requireOwner();
  const { m, e, raw } = await searchParams;
  const today = kstToday();
  const sb = db();
  const { data, error } = await sb.from("daily_lessons").select(DAILY_COLS).gte("publish_date", new Date(Date.now() - 7 * 86400_000).toISOString().slice(0, 10)).order("publish_date").limit(30);
  const list = (data ?? []) as DailyLesson[];
  const todays = list.find((d) => d.publish_date === today);
  // 채움 버튼은 가장 이른 '검수 전' 하나에만 (나머지 승인은 테두리 버튼)
  const firstDraft = list.find((d) => d.status === "draft" && d.publish_date >= today)?.id;

  return (
    <>
      <AdminTop />
      <div className="wrap">
        <h1>매일 수업</h1>
        <p className="muted">매일 19:00(한국)에 승인된 수업만 수강생 1:1 대화방과 반 비공개 그룹으로 올라가요. 검수 전이면 안 올라가고 매니저 봇으로 알려요.</p>
        {m && <div className="notice ok">{raw ? decodeURIComponent(m) : MSG[m] ?? m}</div>}
        {e && <div className="notice">{decodeURIComponent(e)}</div>}
        {error && <div className="notice">수업 표가 아직 없어요 — Supabase SQL Editor에서 <b>0014_storytopik.sql</b>을 실행해 주세요.</div>}

        {todays?.status === "approved" && (
          <form action={postNow} className="card row">
            <span className="grow">오늘({dayKo(today)}) 수업이 승인돼 있어요. 19시를 기다리지 않고 바로 올릴 수도 있어요.</span>
            <button className="btn">지금 올리기</button>
          </form>
        )}

        <h2>지난 7일 · 다음 수업</h2>
        {list.length === 0 && !error && <p className="muted">아직 올린 수업이 없어요. 아래 '수업 파일 올리기'로 제작 도구가 만든 파일을 올려 주세요.</p>}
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
                
                {d.post_note ? ` · ${d.post_note}` : ""}
              </p>
              {d.questions.length !== 10 && d.kind !== "live" ? <p className="chip warn">확인: 문제가 10개가 아니에요</p> : null}
              {d.words.length !== 5 && d.kind !== "test" && d.kind !== "live" ? <p className="chip warn">확인: 단어가 5개가 아니에요</p> : null}
              <div className="row">
                <Link className="btn" href={`/lesson/${d.id}`}>학생 화면으로 보기</Link>
                {d.status === "posted" && <Link className="btn" href={`/admin/lessons/${d.id}`}>문항 분석</Link>}
                <span className="grow" />
                {d.status === "draft" && <button className="btn" formAction={skipLesson}>건너뛰기</button>}
                {(d.status === "approved" || d.status === "skipped") && <button className="btn" formAction={unapproveLesson}>승인 취소</button>}
                {(d.status === "draft" || d.status === "skipped") && <button className={`btn${d.id === firstDraft ? " primary" : ""}`} formAction={approveLesson}>승인 — {dayKo(d.publish_date)} 19:00 공개</button>}
              </div>
            </form>
          );
        })}

        <details className="fold">
        <summary>수업은 어디서 만드나요?</summary>
        <ol className="muted">
          <li>원고(대본·문제·단어)는 노트북 <b>OneDrive › GIEC › STORY CONSULTING › 스토리토픽수업 › 주간 폴더 › 원고</b>에 있어요 — Claude에게 &ldquo;다음 주 원고 써 줘&rdquo;라고 하면 써 줘요.</li>
          <li>Claude가 제작 도구로 검사하고 음성(Azure)을 만들면 <b>올릴파일</b> 폴더에 날짜별 묶음이 생겨요.</li>
          <li>아래 [수업 파일 올리기]로 그 날짜 폴더의 파일을 한꺼번에 올리고 → 학생 화면으로 확인 → 승인.</li>
        </ol>
        </details>

        <details className="fold">
        <summary>수업 파일 올리기 (제작 도구 JSON · mp3)</summary>
        <LessonUpload />
        </details>

      </div>
    </>
  );
}
