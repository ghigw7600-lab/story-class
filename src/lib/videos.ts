import "server-only";
import { db, logEvent } from "./db";
import { MANAGER_BOT_TOKEN } from "./env";
import { CHANNEL, SIGN } from "./channel";
import { mgrCall } from "./tg";
import { containerStatus, createReel, publishReel } from "./instagram";

// 매니저 봇 영상 올리기 (2026-12-09): 대표가 매니저 봇에 보낸 영상 → 텔레그램 채널(file_id 그대로) + 인스타 릴스.
// 인스타는 "공개 주소의 영상"만 받으므로: 텔레그램에서 내려받음(봇 제한 20MB) → 비공개 저장소 videos → 6시간 서명 링크 → 인스타 → 올린 뒤 지움.
// 예약 = publish_at. 예약 실행(cron)마다 processVideos 가 시간 된 것을 처리. 같은 영상을 두 곳에서 동시에 처리하지 않게 updated_at 으로 잠금.

export type Video = {
  id: number; owner_tg: number | null; tg_file_id: string; file_size: number | null; duration: number | null;
  caption: string | null; to_ig: boolean; to_channel: boolean; publish_at: string | null;
  status: "draft" | "scheduled" | "working" | "done" | "failed" | "cancelled";
  ig_container_id: string | null; ig_media_id: string | null; ig_permalink: string | null; channel_message_id: number | null;
  storage_path: string | null; error: string | null; card_message_id: number | null; updated_at: string;
};
export const VIDEO_COLS = "id,owner_tg,tg_file_id,file_size,duration,caption,to_ig,to_channel,publish_at,status,ig_container_id,ig_media_id,ig_permalink,channel_message_id,storage_path,error,card_message_id,updated_at";
export const MAX_TG_DOWNLOAD = 20 * 1024 * 1024; // 텔레그램 봇이 내려받을 수 있는 최대 크기

// 기본 설명글 (현지인 확인 필요)
export const DEFAULT_CAPTION = "🇰🇷 STORY TOPIK — Koreys tili kursi\nTOPIK’ga birga tayyorlanamiz!";
const tgCaption = (c: string | null) => `${c || DEFAULT_CAPTION}${SIGN}`.slice(0, 1024);
const igCaption = (c: string | null) => `${c || DEFAULT_CAPTION}\n\n📲 Telegram: t.me/${CHANNEL.replace(/^@/, "")}\n#topik #koreystili #koreyadaoqish #storytopik`.slice(0, 2200);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type TgRes = { ok: boolean; description?: string; result?: { message_id?: number; file_path?: string } };

// 결과 알림 — 매니저 봇으로 대표에게
async function tell(v: Video, text: string) {
  if (v.owner_tg) await mgrCall("sendMessage", { chat_id: v.owner_tg, text, link_preview_options: { is_disabled: true } });
}

// 텔레그램 → 저장소 → 6시간 서명 링크
async function stage(v: Video): Promise<{ url?: string; path?: string; error?: string }> {
  const f = (await mgrCall("getFile", { file_id: v.tg_file_id })) as TgRes;
  if (!f.ok || !f.result?.file_path) return { error: `텔레그램에서 영상을 못 받았어요 (${f.description ?? "20MB 초과일 수 있음"})` };
  const r = await fetch(`https://api.telegram.org/file/bot${MANAGER_BOT_TOKEN}/${f.result.file_path}`, { signal: AbortSignal.timeout(60000) });
  if (!r.ok) return { error: `영상 내려받기 실패 (HTTP ${r.status})` };
  const bytes = await r.arrayBuffer();
  const path = `v${v.id}-${Date.now()}.mp4`;
  const sb = db().storage.from("videos");
  const up = await sb.upload(path, bytes, { contentType: "video/mp4", upsert: true });
  if (up.error) return { error: `임시 보관 실패: ${up.error.message} — 0013 SQL을 실행했는지 확인` };
  const { data, error } = await sb.createSignedUrl(path, 6 * 3600);
  if (error || !data?.signedUrl) return { error: `임시 링크 실패: ${error?.message ?? "?"}` };
  return { url: data.signedUrl, path };
}

export async function processVideo(v0: Video, waitMs = 30000): Promise<string> {
  const sb = db();
  let v = v0;
  // 잠금: 내가 읽은 뒤 아무도 안 건드렸을 때만 진행
  const claim = async (patch: Partial<Video>) => {
    const now = new Date().toISOString();
    const { data } = await sb.from("manager_videos").update({ ...patch, updated_at: now }).eq("id", v.id).eq("updated_at", v.updated_at).select(VIDEO_COLS).maybeSingle();
    if (data) v = data as Video;
    return !!data;
  };
  const fail = async (why: string) => {
    await claim({ status: "failed", error: why.slice(0, 500) });
    await logEvent(null, "video", String(v.id), `실패: ${why}`);
    await tell(v, `❌ 영상 #${v.id} 올리기 실패\n${why}${v.channel_message_id ? `\n(채널에는 올라갔어요: t.me/${CHANNEL.replace(/^@/, "")}/${v.channel_message_id})` : ""}\n\n다시 하려면 영상을 매니저 봇에 다시 보내 주세요.`);
    return `영상 #${v.id} 실패: ${why}`;
  };
  if (!(await claim({ status: "working" }))) return `영상 #${v.id}: 다른 실행이 처리 중`;

  // ① 텔레그램 채널 (매니저 봇이 채널 관리자여야 함)
  if (v.to_channel && !v.channel_message_id) {
    const r = (await mgrCall("sendVideo", { chat_id: CHANNEL, video: v.tg_file_id, caption: tgCaption(v.caption), supports_streaming: true })) as TgRes;
    if (!r.ok) return fail(`채널: ${r.description ?? "?"} — 매니저 봇을 @storytopik 관리자(메시지 게시)로 넣었는지 확인`);
    await claim({ channel_message_id: r.result?.message_id ?? null });
  }

  // ② 인스타 릴스
  if (v.to_ig && !v.ig_media_id) {
    if (!v.ig_container_id) {
      if ((v.file_size ?? 0) > MAX_TG_DOWNLOAD) return fail("20MB가 넘어서 인스타에는 못 올려요 (텔레그램 봇 제한)");
      const s = await stage(v);
      if (!s.url) return fail(s.error ?? "?");
      const c = await createReel(s.url, igCaption(v.caption));
      if (!c.id) return fail(`인스타: ${c.error?.error_user_msg || c.error?.message || "?"}`);
      await claim({ ig_container_id: c.id, storage_path: s.path ?? null });
    }
    // 인스타가 영상을 처리할 때까지 기다림 (못 끝나면 다음 예약 실행 때 이어서)
    const until = Date.now() + waitMs;
    let st = await containerStatus(v.ig_container_id!);
    while (st.code === "IN_PROGRESS" && Date.now() + 8000 < until) { await sleep(8000); st = await containerStatus(v.ig_container_id!); }
    if (st.code === "ERROR" || st.code === "EXPIRED") return fail(`인스타 영상 처리 실패 (${st.code}${st.detail ? `: ${st.detail}` : ""}) — 세로 9:16, 3초~15분, mp4 인지 확인`);
    if (st.code !== "FINISHED") { await claim({}); return `영상 #${v.id}: 인스타 처리 중 — 다음 실행 때 다시 확인`; }
    const p = await publishReel(v.ig_container_id!);
    if (!p.id) return fail(`인스타 게시: ${p.error}`);
    await claim({ ig_media_id: p.id, ig_permalink: p.permalink ?? null });
    if (v.storage_path) await sb.storage.from("videos").remove([v.storage_path]);
  }

  await claim({ status: "done", error: null });
  await logEvent(null, "video", String(v.id), "올림");
  const links = [
    v.ig_media_id ? `📸 인스타: ${v.ig_permalink ?? "올라감"}` : "",
    v.channel_message_id ? `📢 채널: t.me/${CHANNEL.replace(/^@/, "")}/${v.channel_message_id}` : "",
  ].filter(Boolean).join("\n");
  await tell(v, `✅ 영상 #${v.id} 올렸어요\n${links}`);
  return `영상 #${v.id} 올림`;
}

// 예약 실행마다: 시간이 된(10분 여유) 예약 영상 + 인스타 처리 중이던 영상
export async function processVideos(waitMs = 25000): Promise<string[]> {
  const soon = new Date(Date.now() + 10 * 60_000).toISOString();
  const { data, error } = await db().from("manager_videos").select(VIDEO_COLS).in("status", ["scheduled", "working"]).lte("publish_at", soon).order("publish_at").limit(3);
  if (error || !data?.length) return [];
  const out: string[] = [];
  for (const v of data as Video[]) {
    // 'working'인데 10분 넘게 멈춰 있으면(실행이 중간에 끊김) 다시 시도
    if (v.status === "working" && !v.ig_container_id && Date.now() - Date.parse(v.updated_at) < 10 * 60_000) continue;
    out.push(await processVideo(v, waitMs).catch((e) => `영상 #${v.id} 오류: ${String(e).slice(0, 80)}`));
  }
  return out;
}
