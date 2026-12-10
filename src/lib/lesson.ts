// AI 판서 강의 데이터 형식 (2026-12-10)
// 음성은 미리 만든 파일, 화면 변화는 전부 "음성 몇 초에 무엇" 표(events)로 정해 둔다.
// 플레이어는 audio.currentTime 만 보고 그린다 → 기기·인터넷·배속이 달라도 소리와 판서가 어긋나지 않음.

export type Word = [t: number, c: number, n: number]; // 말한 시각, 문장 안 글자 위치, 글자 수

export type LessonEvent =
  | { t: number; type: "clear" }
  | { t: number; type: "subtitle"; ko: string; uz: string; words: Word[] }
  | { t: number; type: "write"; id: string; text: string; style: string }
  | { t: number; type: "laser" | "circle" | "underline" | "highlight" | "strike"; line: string; target: string; word?: string }
  | { t: number; type: "quiz"; q?: string; choices: string[]; answer: number };

export type Chapter = { title: { ko: string; uz: string }; audio: string; duration: number; events: LessonEvent[] };

export type Lesson = {
  id: string;
  title: { ko: string; uz: string };
  level: string;
  reviewedBy?: string;
  chapters: Chapter[];
};

export const lessonSeconds = (l: Lesson) => l.chapters.reduce((s, c) => s + c.duration, 0);
