import "server-only";
import { db } from "./db";
import { EXAM_COLS, tashkentToday, type ExamEvent } from "./exams";

// 홈페이지에 보이는 채널 연동 정보 (2026-12-05, 대표 "가+다")
// ① 다가오는 TOPIK 시험 — 관리 화면 [📅 시험]의 exam_events
// ② 최근 채널 학습 글 — 봇 자료실에 자동으로 쌓이는 채널 글 링크(library_items.source 있는 것)
// DB가 없거나 실패해도 홈페이지는 떠야 하므로 오류는 빈 목록으로 돌려줌.

export async function upcomingExams(limit = 6): Promise<ExamEvent[]> {
  try {
    const { data } = await db().from("exam_events").select(EXAM_COLS).eq("active", true)
      .gte("exam_date", tashkentToday()).order("exam_date").limit(limit);
    return (data ?? []) as ExamEvent[];
  } catch {
    return [];
  }
}

export type ChannelPost = { id: number; title: string; url: string; category: string; created_at: string };

export async function recentPosts(limit = 6): Promise<ChannelPost[]> {
  try {
    const { data } = await db().from("library_items").select("id,title,url,category,created_at")
      .not("source", "is", null).eq("active", true).not("url", "is", null)
      .order("created_at", { ascending: false }).limit(limit);
    return (data ?? []) as ChannelPost[];
  } catch {
    return [];
  }
}
