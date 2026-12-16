// 소식 초안 검사: node tools/manager/check.mjs [파일…]  (파일을 안 주면 가장 최근 파일)
// 서버(src/lib/newsdrafts.ts checkDraft)와 같은 기준 + 중복·금지 표현·길이 경고. 오류가 있으면 종료 코드 1.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../content/news");
const all = readdirSync(dir).filter((f) => /^\d{4}-\d{2}-\d{2}.*\.json$/.test(f)).sort();
const targets = process.argv.slice(2).map((f) => path.basename(f));
const check = targets.length ? targets : all.slice(-1);
if (!check.length) { console.log("검사할 파일이 없어요"); process.exit(0); }

const KINDS = ["trend", "job", "visa", "kpop", "kfun", "love", "topik", "study", "korea", "kculture"];
const BANNED = [/kafolat/i, /100\s?%/, /oson pul/i, /pul ishlash oson/i, /ish topib beramiz/i, /garant/i];
const errors = [], warns = [];
const older = new Set();
for (const f of all) if (!check.includes(f) && all.indexOf(f) >= all.length - 31) {
  try { const j = JSON.parse(readFileSync(path.join(dir, f), "utf8")); for (const d of j.items ?? j) older.add(String(d.url).trim()); } catch { /* 무시 */ }
}
for (const f of check) {
  let j;
  try { j = JSON.parse(readFileSync(path.join(dir, f), "utf8")); } catch (e) { errors.push(`${f}: JSON 오류 ${e.message}`); continue; }
  const items = Array.isArray(j) ? j : j.items;
  if (!Array.isArray(items)) { errors.push(`${f}: items 배열이 없어요`); continue; }
  const count = {};
  const seen = new Set();
  items.forEach((d, i) => {
    const at = `${f} #${i + 1}`;
    if (!/^https?:\/\/\S+$/.test(d.url ?? "")) errors.push(`${at}: url`);
    if (!KINDS.includes(d.kind)) errors.push(`${at}: kind '${d.kind}'`);
    if (d.cta && !["class", "consult"].includes(d.cta)) errors.push(`${at}: cta '${d.cta}'`);
    for (const k of ["source_name", "title_ko", "summary_ko", "title_uz", "body_uz"]) if (!String(d[k] ?? "").trim()) errors.push(`${at}: ${k} 비어 있음`);
    if ((d.title_uz ?? "").length > 120) errors.push(`${at}: title_uz ${d.title_uz.length}자 (최대 120)`);
    if ((d.body_uz ?? "").length > 700) errors.push(`${at}: body_uz ${d.body_uz.length}자 (최대 700)`);
    if ((d.title_uz ?? "").length > 90) warns.push(`${at}: 제목이 길어요 (${d.title_uz.length}자)`);
    if ((d.body_uz ?? "").length > 450) warns.push(`${at}: 본문이 길어요 (${d.body_uz.length}자) — 가벼운 소식은 2~3줄`);
    if (/\d[\d\s.,]*\s?(nafar|ming|mln|%)/i.test(d.title_uz ?? "")) warns.push(`${at}: 제목이 통계 기사처럼 보여요 — 숫자보다 궁금증 생기는 제목으로`);
    const uz = `${d.title_uz ?? ""}\n${d.body_uz ?? ""}`;
    if (d.kind === "love") warns.push(`${at}: love는 예전 종류 — kpop 또는 kfun으로`);
    if (d.kind === "kpop" && /sevgili|juftlik|turmush|ajrash|♥/i.test(uz)) warns.push(`${at}: K-POP 글에 열애·결혼·이별 소재 — 대표가 원치 않음`);
    for (const b of BANNED) if (b.test(uz)) errors.push(`${at}: 금지 표현 ${b}`);
    if (/izohlarda yozing|izoh qoldiring/i.test(uz)) warns.push(`${at}: 버튼이 붙어 댓글 칸이 숨겨져요 — 댓글 요청 문구는 빼 주세요`);
    if (/\b[ogOG]'/.test(uz)) warns.push(`${at}: o' g' 대신 o‘ g‘`);
    if (d.kind === "korea" && !/^📌/.test(d.body_uz ?? "") && !/^📌/.test(d.title_uz ?? "")) warns.push(`${at}: korea 글은 '📌 Koreyada o‘qiyotgan…' 첫 줄 권장`);
    if (seen.has(d.url) || older.has(String(d.url).trim())) errors.push(`${at}: 이미 쓴 url`);
    seen.add(d.url);
    count[d.kind] = (count[d.kind] ?? 0) + 1;
  });
  for (const [k, max] of Object.entries({ trend: 2, job: 2, visa: 2, kpop: 2, kfun: 2, love: 0, topik: 1, study: 1, korea: 1, kculture: 1 })) if ((count[k] ?? 0) > max) warns.push(`${f}: ${k} ${count[k]}개 (하루 ${max}개 권장)`);
  console.log(`${f}: ${items.length}개 ${JSON.stringify(count)}`);
  if (items.length > 6) warns.push(`${f}: 하루 6개 넘음 (${items.length}개)`);
}
warns.forEach((w) => console.log("경고:", w));
errors.forEach((e) => console.log("오류:", e));
console.log(errors.length ? `❌ 오류 ${errors.length}개` : "✅ 통과");
process.exit(errors.length ? 1 : 0);
