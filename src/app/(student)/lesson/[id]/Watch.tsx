"use client";
import { useCallback } from "react";
import LessonPlayer from "@/components/LessonPlayer";
import type { Lesson } from "@/lib/lesson";
import { markWatched, saveWatch } from "./actions";

// 수업 화면의 플레이어: 들은 위치를 가끔 서버에 저장(강의실 진도율), 끝까지 들으면 '봄'으로 기록
// resumeAt = 서버에 남은 들은 위치 → 다른 기기에서 열어도 이어서 시작
export default function Watch({ id, lesson, lang, resumeAt, endSub, endCta }: { id: number; lesson: Lesson; lang: "ko" | "uz"; resumeAt?: number; endSub?: string; endCta?: { href: string; label: string } }) {
  const onEnd = useCallback(() => { void markWatched(id); }, [id]);
  const onProgress = useCallback((sec: number) => { void saveWatch(id, sec); }, [id]);
  return <LessonPlayer lesson={lesson} lang={lang} resumeAt={resumeAt} endSub={endSub} endCta={endCta} onEnd={onEnd} onProgress={onProgress} />;
}
