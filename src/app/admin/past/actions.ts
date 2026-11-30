"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db, logEvent } from "@/lib/db";
import { requireOwner } from "@/lib/session";
import { CARD_COLS4, type Card } from "@/lib/cards";
import { postPast } from "@/lib/past";

const back = (q: string) => { revalidatePath("/admin/past"); redirect(`/admin/past?${q}`); };

export async function postPastNow(f: FormData) {
  const me = await requireOwner();
  const { data } = await db().from("daily_cards").select(CARD_COLS4).eq("id", Number(f.get("id"))).maybeSingle();
  if (!data) back("e=" + encodeURIComponent("없는 글이에요"));
  const r = await postPast(data as unknown as Card);
  await logEvent(me.tg_id, "auto", "past", `지금 올림: ${r}`);
  back((r.includes("실패") || r.includes("아직") ? "e=" : "m=") + encodeURIComponent(r + " — 정답은 오늘 20시(한국 자정)에 답장으로"));
}

export async function rejectPast(f: FormData) {
  await requireOwner();
  await db().from("daily_cards").update({ status: "rejected" }).eq("id", Number(f.get("id"))).eq("kind", "past");
  back("m=" + encodeURIComponent("버렸어요"));
}
