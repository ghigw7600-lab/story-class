"use client";
import { useCallback } from "react";
import LessonPlayer from "@/components/LessonPlayer";
import type { Lesson } from "@/lib/lesson";
import { markWatched, saveWatch } from "./actions";

// 수업 화면의 플레이어: 들은 위치를 가끔 서버에 저장(강의실 진도율), 끝까지 들으면 '봄'으로 기록
export default function Watch({ id, lesson, lang }: { id: number; lesson: Lesson; lang: "ko" | "uz" }) {
  const onEnd = useCallback(() => { void markWatched(id); }, [id]);
  const onProgress = useCallback((sec: number) => { void saveWatch(id, sec); }, [id]);
  return <LessonPlayer lesson={lesson} lang={lang} onEnd={onEnd} onProgress={onProgress} />;
}
