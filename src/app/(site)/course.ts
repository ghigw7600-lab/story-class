import { type Course, won } from "@/lib/site";

// 과정 표기 도우미 — 비어 있는 값은 null 을 돌려줘서 화면에서 '입력 필요'로 보이게 함
export const schedule = (c: Course) =>
  c.weeks && c.perWeek && c.minutes ? `${c.weeks}주 · 주 ${c.perWeek}회 · 회당 ${c.minutes}분` : null;

export const totalHours = (c: Course) => {
  if (!(c.weeks && c.perWeek && c.minutes)) return null;
  const h = (c.weeks * c.perWeek * c.minutes) / 60;
  return `총 ${Number.isInteger(h) ? h : h.toFixed(1)}시간`;
};

export const fee = (c: Course) => (c.fee === null ? null : c.fee === 0 ? "무료" : won(c.fee));
