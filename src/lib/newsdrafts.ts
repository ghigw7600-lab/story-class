import "server-only";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { db, logEvent } from "./db";
import { NEWS_COLS, type NewsItem } from "./news";
import { setSetting } from "./settings";
import { hasManager, mgrNotify, sendNewsCards } from "./manager";

// 매일 Claude 예약 작업이 쓴 소식 초안(content/news/YYYY-MM-DD.json) → news_items(초안) → 매니저 봇 카드 (2026-12-09)
// 예약 실행(cron)마다 돌지만, 같은 원문 주소(url)는 한 번만 들어가서 카드도 한 번만 감.
// 형식·규칙은 tools/manager/README.md (예약 작업이 그대로 따름), 검사는 tools/manager/check.mjs 와 같은 기준.

export const NEWS_KINDS = ["trend", "job", "visa", "kpop", "kfun", "love", "topik", "study", "korea", "kculture"];
type Draft = { url?: string; source_name?: string; kind?: string; cta?: string; title_ko?: string; summary_ko?: string; title_uz?: string; body_uz?: string };

export function checkDraft(d: Draft): string | null {
  if (!d || typeof d !== "object") return "형식 오류";
  if (!/^https?:\/\/\S+$/.test(d.url ?? "")) return "url 없음";
  if (!NEWS_KINDS.includes(d.kind ?? "")) return `kind 오류(${d.kind})`;
  for (const k of ["source_name", "title_ko", "summary_ko", "title_uz", "body_uz"] as const) if (!(d[k] ?? "").trim()) return `${k} 비어 있음`;
  if ((d.title_uz ?? "").length > 120) return "title_uz 120자 넘음";
  if ((d.body_uz ?? "").length > 700) return "body_uz 700자 넘음";
  return null;
}

export async function syncNewsDrafts(): Promise<string | null> {
  const dir = path.join(process.cwd(), "content", "news");
  let files: string[];
  try { files = readdirSync(dir).filter((f) => /^\d{4}-\d{2}-\d{2}.*\.json$/.test(f)).sort().slice(-10); } catch { return null; }
  const sb = db();
  // 2주 지난 초안·승인 대기 소식은 낡았으니 자동으로 뺌
  await sb.from("news_items").update({ status: "ignored" }).in("status", ["draft", "approved"]).lt("created_at", new Date(Date.now() - 14 * 86400_000).toISOString());
  const rows: Record<string, string>[] = [];
  const bad: string[] = [];
  for (const f of files) {
    try {
      const j = JSON.parse(readFileSync(path.join(dir, f), "utf8")) as { items?: Draft[] } | Draft[];
      for (const d of Array.isArray(j) ? j : j.items ?? []) {
        const e = checkDraft(d);
        if (e) { bad.push(`${f}: ${e}`); continue; }
        rows.push({ url: d.url!.trim(), title: d.title_ko!, source_name: d.source_name!, kind: d.kind!, cta: d.cta === "consult" ? "consult" : "class",
          title_ko: d.title_ko!, summary_ko: d.summary_ko!, title_uz: d.title_uz!.trim(), body_uz: d.body_uz!.trim(), status: "draft" });
      }
    } catch { bad.push(`${f}: JSON 오류`); }
  }
  if (!rows.length) return bad.length ? `소식 초안 형식 오류 ${bad.length}개` : null;
  const { data, error } = await sb.from("news_items").upsert(rows, { onConflict: "url", ignoreDuplicates: true }).select(NEWS_COLS);
  if (error) return `소식 초안 넣기 실패: ${error.message}`;
  const fresh = (data ?? []) as NewsItem[];
  if (!fresh.length) return null;
  await setSetting("news_last_sync", new Date(Date.now() + 9 * 3600_000).toISOString());
  await logEvent(null, "news", "drafts", `새 초안 ${fresh.length}개${bad.length ? ` · 형식 오류 ${bad.length}` : ""}`);
  if (hasManager()) await sendNewsCards(fresh.slice(0, 8));
  else await mgrNotify(`📰 새 소식 초안 ${fresh.length}개가 왔어요. 관리 화면 [📰 소식]에서 확인하고 [승인]해 주세요.`);
  return `소식 초안 ${fresh.length}개 새로`;
}
