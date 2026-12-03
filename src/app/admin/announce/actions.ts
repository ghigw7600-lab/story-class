"use server";
import { redirect } from "next/navigation";
import { logEvent } from "@/lib/db";
import { requireOwner } from "@/lib/session";
import { postAnnounce, postFollow, cancelFollow, scheduleFollow, type AnnBtn } from "@/lib/announce";

export async function sendAnnounce(f: FormData) {
  const me = await requireOwner();
  const s = (k: string) => String(f.get(k) ?? "");
  const btn = (s("btn") || "wait") as AnnBtn;
  const res = await postAnnounce({
    text: s("text"), btn, pin: f.get("pin") === "on", image: f.get("image") === "on",
    badge: s("badge"), title: s("title").replace(/\r/g, ""), sub: s("sub"),
  });
  let r = res.msg;
  if (res.id && f.get("follow") === "on" && s("follow_text").trim()) {
    const due = await scheduleFollow(s("follow_text").replace(/\r/g, ""), btn, Math.max(1, Number(s("follow_days")) || 3), res.id);
    r += ` · 후속 글은 ${due.slice(5).replace("-", "/")} 20시에 올라가요`;
  }
  await logEvent(me.tg_id, "announce", "post", r);
  redirect(`/admin/announce?${r.includes("실패") ? "e" : "m"}=${encodeURIComponent(r)}`);
}

export async function followNow() {
  const me = await requireOwner();
  const r = (await postFollow(true)) ?? "예약된 후속 글이 없어요";
  await logEvent(me.tg_id, "announce", "follow", r);
  redirect(`/admin/announce?${r.includes("실패") ? "e" : "m"}=${encodeURIComponent(r)}`);
}
export async function followCancel() {
  await requireOwner();
  await cancelFollow();
  redirect(`/admin/announce?m=${encodeURIComponent("후속 글 예약을 취소했어요")}`);
}

// 이미 올린 공지에 후속 글만 예약 (채널 글 링크를 넣으면 그 글에 답장)
export async function followOnly(f: FormData) {
  const me = await requireOwner();
  const s = (k: string) => String(f.get(k) ?? "");
  const reply = Number(s("link").trim().match(/\/(\d+)\/?$/)?.[1]) || undefined;
  const due = await scheduleFollow(s("follow_text").replace(/\r/g, ""), (s("btn") || "wait") as AnnBtn, Math.max(0, Number(s("follow_days")) || 0), reply);
  const r = `후속 글을 ${due.slice(5).replace("-", "/")} 20시로 예약했어요${reply ? " (공지에 답장)" : ""}`;
  await logEvent(me.tg_id, "announce", "follow_only", r);
  redirect(`/admin/announce?m=${encodeURIComponent(r)}`);
}
