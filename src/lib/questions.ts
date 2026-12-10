import "server-only";
import { db } from "./db";
import { getSetting } from "./settings";

// 학생 질문 (2026-12-10 대표): 봇이 대신 전달하지 않음 — 우즈벡 학생은 사람과 바로 이야기하는 걸 선호.
//  ① 반 비공개 그룹방에서 질문 (기본 — 원장·강사가 그 방에서 바로 답)
//  ② 원장 개인 텔레그램 계정으로 1:1 (그룹에서 묻기 어려운 질문)
// 개인 계정 아이디 = 관리 화면 [📘 수업] → '질문 받는 개인 계정' (설정 direct_contact). 우즈벡어 문구는 현지인 확인 필요.

export const directContact = async () => (await getSetting("direct_contact")).trim().replace(/^@/, "");

/** 이 학생이 들어가 있는 반 그룹 초대 링크 (수강 중인 반, 링크가 있는 것) */
export async function classGroupLinks(tgId: number): Promise<{ name: string; link: string }[]> {
  const { data: en } = await db().from("enrollments").select("class_id").eq("tg_id", tgId).eq("status", "active");
  const ids = (en ?? []).map((r) => r.class_id);
  if (!ids.length) return [];
  const { data } = await db().from("classes").select("name, group_link").in("id", ids).not("group_link", "is", null);
  return (data ?? []).filter((c) => c.group_link).map((c) => ({ name: c.name as string, link: c.group_link as string }));
}

/** [❓ 질문하기] 답: 반 그룹방 + 원장 개인 계정 버튼 */
export async function askReply(tgId: number, lang: "uz" | "ko") {
  const [groups, me] = await Promise.all([classGroupLinks(tgId), directContact()]);
  const rows: { text: string; url: string }[][] = groups.map((g) => [{ text: `💬 ${g.name}`, url: g.link }]);
  if (me) rows.push([{ text: lang === "ko" ? "👤 원장님께 1:1로 묻기" : "👤 Direktorga shaxsan yozish", url: `https://t.me/${me}` }]);
  const text = lang === "ko"
    ? (groups.length
      ? "❓ 질문은 반 그룹방에 올려 주세요 — 원장님이 그 방에서 바로 답해요. 다른 친구도 같은 걸 궁금해할 수 있어요.\n\n그룹에서 묻기 어려운 질문은 원장님께 1:1로 보내도 돼요 👇"
      : "❓ 궁금한 게 있으면 원장님께 바로 1:1로 물어보세요 👇")
    : (groups.length
      ? "❓ Savolingizni guruhingizga yozing — direktor o‘sha yerda darhol javob beradi. Boshqalar ham xuddi shu narsani bilmoqchi bo‘lishi mumkin.\n\nGuruhda so‘rash noqulay bo‘lsa, direktorga shaxsan yozing 👇"
      : "❓ Savolingiz bo‘lsa, direktorga to‘g‘ridan-to‘g‘ri yozing 👇");
  return { text, reply_markup: rows.length ? { inline_keyboard: rows } : undefined };
}
