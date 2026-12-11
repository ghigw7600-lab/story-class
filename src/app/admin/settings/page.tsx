import Link from "next/link";
import { requireOwner } from "@/lib/session";
import { db } from "@/lib/db";
import { directContact } from "@/lib/questions";
import { setContact, setGroup, setLevelRequired } from "../lessons/actions";
import { levelRequired } from "@/lib/enroll";

// 설정 › 연락처·그룹방·수강 신청 규칙 (2026-12-11) — 가끔 바꾸는 것만. 질문 받는 개인 계정·반 그룹방은 예전 '매일 수업' 화면에서 옮겨 옴
export const dynamic = "force-dynamic";
const MSG: Record<string, string> = { group: "반 그룹방을 저장했어요.", contact: "질문 받는 개인 계정을 저장했어요.", lv_on: "이제 수준 테스트를 봐야 수강 신청할 수 있어요.", lv_off: "이제 수준 테스트 없이도 수강 신청할 수 있어요." };

export default async function Settings({ searchParams }: { searchParams: Promise<{ m?: string; e?: string }> }) {
  await requireOwner();
  const { m, e } = await searchParams;
  const [contact, lvOn, { data: classes }] = await Promise.all([
    directContact(), levelRequired(),
    db().from("classes").select("id, name, status, group_chat_id, group_link").in("status", ["open", "running"]).order("created_at"),
  ]);
  return (
    <div className="wrap">
      <h1>연락처·그룹방·신청 규칙</h1>
      {m && MSG[m] && <div className="notice ok">{MSG[m]}</div>}
      {e && <div className="notice err">{decodeURIComponent(e)}</div>}

      <section aria-labelledby="cH">
        <h2 id="cH">학생 질문 받는 곳</h2>
        <p className="muted">봇이 대신 전달하지 않아요. 학생은 반 그룹방에서 묻고, 그룹에서 묻기 어려운 건 원장님 개인 계정으로 1:1로 보내요. 봇의 질문하기·매일 수업 글·수업 화면에 이 두 버튼이 나와요.</p>
        <form action={setContact} className="card set-row">
          <label>원장님 개인 텔레그램 아이디<input className="input" name="direct_contact" defaultValue={contact} placeholder="@아이디" /></label>
          <button className="btn">저장</button>
        </form>
      </section>

      <section aria-labelledby="gH">
        <h2 id="gH">반 비공개 그룹방</h2>
        <p className="muted">매일 수업은 반별 비공개 그룹방에도 올라가요. 그룹에 봇(@storykorean_bot)을 관리자로 넣고 그룹 번호(-100으로 시작)와 학생 초대 링크(https://t.me/+…)를 적어 주세요.</p>
        {(classes ?? []).length === 0 && <p className="muted">모집 중·수업 중인 반이 없어요.</p>}
        {(classes ?? []).map((c) => (
          <form key={c.id} action={setGroup} className="card set-row">
            <input type="hidden" name="class_id" value={c.id} />
            <b className="set-name">{c.name}</b>
            <label>그룹 번호<input className="input" name="group_chat_id" defaultValue={c.group_chat_id ?? ""} placeholder="-1001234567890" inputMode="numeric" /></label>
            <label>초대 링크<input className="input" name="group_link" defaultValue={c.group_link ?? ""} placeholder="https://t.me/+초대링크" /></label>
            <button className="btn">저장</button>
          </form>
        ))}
      </section>

      <section aria-labelledby="lH">
        <h2 id="lH">수강 신청 전 수준 테스트</h2>
        <p className="muted">지금: <b>{lvOn ? "필수 (테스트를 봐야 신청 가능)" : "선택 (테스트 없이도 신청 가능)"}</b>. 학생이 테스트 결과 화면에서 [봇으로 보내기]를 눌러야 기록돼요. 입금 기한은 신청 후 24시간이에요.</p>
        <form action={setLevelRequired}>
          <input type="hidden" name="on" value={lvOn ? "off" : "on"} />
          <button className="btn">{lvOn ? "필수 끄기" : "필수로 켜기"}</button>
        </form>
      </section>

      <section aria-labelledby="bH">
        <h2 id="bH">봇 연결 다시 하기</h2>
        <p className="muted">봇이 답을 안 하거나 메뉴 버튼이 이상할 때만 누르세요. 웹훅·메뉴 버튼을 다시 등록해요.</p>
        <a className="btn" href="/api/bot/setup">봇 다시 연결</a>
      </section>
      <p className="muted set-more">채널 고정 메뉴는 <Link href="/admin/menu">채널 › 고정 메뉴</Link>에 있어요.</p>
    </div>
  );
}
