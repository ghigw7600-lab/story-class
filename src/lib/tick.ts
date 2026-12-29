import "server-only";
import { syncContent } from "./contentsync";
import { syncNewsDrafts } from "./newsdrafts";
import { processVideos } from "./videos";
import { refreshIg } from "./instagram";
import { expireUnpaid } from "./enroll";
import { runCampaigns } from "./reelcamp";
import { postConsulting } from "./consultposts";

// 모든 채널 예약 실행(cron)의 맨 처음에 한 번: 새 콘텐츠 묶음 · 소식 초안 · 시간 된 영상 · 인스타 토큰 연장 · 입금 기한 지난 신청 취소 · 릴스 캠페인 시간 된 글
export async function tick(origin: string): Promise<string | null> {
  const safe = async <T,>(name: string, f: () => Promise<T>): Promise<T | string> => {
    try { return await f(); } catch (e) { return `${name} 오류: ${String(e).slice(0, 80)}`; }
  };
  const out = [
    await safe("콘텐츠", () => syncContent(origin)),
    await safe("소식 초안", () => syncNewsDrafts()),
    await safe("영상", () => processVideos()),
    await safe("인스타 토큰", () => refreshIg()),
    await safe("입금 기한", () => expireUnpaid(origin)),
    await safe("릴스 캠페인", () => runCampaigns(origin)),
    await safe("컨설팅 글", () => postConsulting()),
  ].flat().filter((x): x is string => typeof x === "string" && !!x);
  return out.length ? out.join(" · ") : null;
}
