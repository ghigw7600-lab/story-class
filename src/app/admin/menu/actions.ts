"use server";
import { redirect } from "next/navigation";
import { requireOwner } from "@/lib/session";
import { logEvent } from "@/lib/db";
import { postChannelMenu } from "@/lib/channelmenu";

export async function postMenu() {
  const me = await requireOwner();
  const r = await postChannelMenu();
  await logEvent(me.tg_id, "channel", "menu", r.msg);
  redirect(`/admin/menu?${r.ok ? "m" : "e"}=${encodeURIComponent(r.msg)}`);
}
