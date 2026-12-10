"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireMe } from "@/lib/session";

// 학생 화면 언어 (우즈벡어 ↔ 한국어)
export async function switchLang(f: FormData) {
  const me = await requireMe();
  const lang = String(f.get("lang")) === "ko" ? "ko" : "uz";
  await db().from("people").update({ lang }).eq("tg_id", me.tg_id);
  revalidatePath("/", "layout");
}
