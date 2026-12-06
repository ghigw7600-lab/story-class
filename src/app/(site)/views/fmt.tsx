import { type Course, type Lang, won, wonUz } from "@/lib/site";
import V from "../V";

// 과정 표기 도우미 — 빈 값은 V 가 노란 '입력 필요'로 보여 줌

export function Sched({ c, lang }: { c: Course; lang: Lang }) {
  const per = c.perWeek && c.minutes
    ? lang === "ko" ? `주 ${c.perWeek}회 · 회당 ${c.minutes}분` : `haftasiga ${c.perWeek} marta · ${c.minutes} daqiqadan`
    : null;
  const weeks = c.weeks ? (lang === "ko" ? `${c.weeks}주` : `${c.weeks} hafta`) : null;
  return <><V v={weeks} need="교습 기간" /> · <V v={per} need="수업 횟수·시간" /></>;
}

export function Total({ c, lang }: { c: Course; lang: Lang }) {
  if (!(c.weeks && c.perWeek && c.minutes)) return <V v={null} need="총 교습시간" />;
  const h = (c.weeks * c.perWeek * c.minutes) / 60;
  const n = Number.isInteger(h) ? String(h) : h.toFixed(1);
  return <>{lang === "ko" ? `총 ${n}시간` : `jami ${n} soat`}</>;
}

export function Fee({ c, lang }: { c: Course; lang: Lang }) {
  return <V v={c.fee === null ? null : lang === "ko" ? won(c.fee) : wonUz(c.fee)} need="교습비" />;
}

export function Cap({ c, lang }: { c: Course; lang: Lang }) {
  return <V v={c.capacity === null ? null : lang === "ko" ? `${c.capacity}명` : `${c.capacity} kishi`} need="정원" />;
}

const WEEK_KO = ["일", "월", "화", "수", "목", "금", "토"];
const MONTHS_UZ = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];

export function day(d: string, lang: Lang) {
  const [y, m, dd] = d.split("-").map(Number);
  if (lang === "uz") return `${dd}-${MONTHS_UZ[m - 1]} ${y}`;
  const w = WEEK_KO[new Date(`${d}T00:00:00Z`).getUTCDay()];
  return `${y}.${String(m).padStart(2, "0")}.${String(dd).padStart(2, "0")} (${w})`;
}
