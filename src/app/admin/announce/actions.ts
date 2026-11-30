"use server";
import { redirect } from "next/navigation";
import { logEvent } from "@/lib/db";
import { requireOwner } from "@/lib/session";
import { postAnnounce, type AnnBtn } from "@/lib/announce";

export async function sendAnnounce(f: FormData) {
  const me = await requireOwner();
  const s = (k: string) => String(f.get(k) ?? "");
  const r = await postAnnounce({
    text: s("text"), btn: (s("btn") || "wait") as AnnBtn, pin: f.get("pin") === "on", image: f.get("image") === "on",
    badge: s("badge"), title: s("title").replace(/\r/g, ""), sub: s("sub"),
  });
  await logEvent(me.tg_id, "announce", "post", r);
  redirect(`/admin/announce?${r.includes("실패") ? "e" : "m"}=${encodeURIComponent(r)}`);
}
