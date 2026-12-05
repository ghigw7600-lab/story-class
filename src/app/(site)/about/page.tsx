import type { Metadata } from "next";
import { SITE } from "@/lib/site";
import V from "../V";

export const metadata: Metadata = { title: "학원 소개" };

// 학원 소개 · 원격교습 운영 환경 · 오시는 길
export default function About() {
  return (
    <>
      <section className="s-page-head">
        <div className="s-in">
          <h1>학원 소개</h1>
          <p>
            {SITE.academyName}({SITE.brand})은 한국 유학을 준비하는 중앙아시아 학생에게 실시간 온라인으로 한국어와 TOPIK을 가르치는 원격학원입니다.
          </p>
        </div>
      </section>

      <div className="s-body">
        <div className="s-in">
          <h2>설립 목적</h2>
          <div className="s-prose">
            <p>
              우즈베키스탄·키르기스스탄에는 한국 유학을 원하는 학생이 많지만, 한국인 강사에게 체계적으로 배울 기회는 부족합니다.
              {SITE.operator}는 유학 상담을 하며 이 문제를 직접 보아 왔고, 학생이 자기 나라에서 한국 수업을 듣고 TOPIK을 준비할 수 있도록 원격학원을 열었습니다.
            </p>
            <p>교습 대상은 한국어를 배우려는 외국인 학습자입니다. 학생 화면과 안내는 우즈베크어·러시아어로 제공합니다.</p>
          </div>

          <h2>원격교습 운영 환경</h2>
          <div className="s-tablewrap">
            <table className="s-table small">
              <thead><tr><th scope="col">구분</th><th scope="col">내용</th></tr></thead>
              <tbody>
                <tr><th scope="row">실시간 수업</th><td>Zoom 유료 계정으로 반마다 고정 수업방을 만들어 진행</td></tr>
                <tr><th scope="row">수강 관리 시스템</th><td>이 홈페이지와 연결된 수강 관리 프로그램(자체 개발): 수강 신청, 입금 확인, 수강생 명단, 출석부, 수업 기록</td></tr>
                <tr><th scope="row">수강생 본인 확인</th><td>텔레그램 계정 인증(서명 확인)으로 로그인 — 수강생 본인만 자기 수업에 입장</td></tr>
                <tr><th scope="row">출석 기록</th><td>[수업 들어가기]를 누른 시각을 자동 기록해 출석·지각을 구분하고 반별 출석부로 보관</td></tr>
                <tr><th scope="row">서버·데이터</th><td>Vercel(웹 서버, 서울 지역) · Supabase(데이터베이스, 서울 지역), 수강생 정보는 암호화 통신으로만 주고받음</td></tr>
                <tr><th scope="row">학습 자료·안내</th><td>텔레그램 채널 @{SITE.telegramChannel} · 수업 봇 자료실</td></tr>
              </tbody>
            </table>
          </div>

          <h2>학원 정보</h2>
          <dl className="s-info">
            <div><dt>학원 명칭</dt><dd>{SITE.academyName}</dd></div>
            <div><dt>학원 등록번호</dt><dd>{SITE.regNo || "등록 신청 중"}</dd></div>
            <div><dt>관할 교육지원청</dt><dd>{SITE.office}</dd></div>
            <div><dt>설립·운영자</dt><dd><V v={SITE.owner} need="대표자" /></dd></div>
            <div><dt>사업자등록번호</dt><dd><V v={SITE.bizNo} need="사업자번호" /></dd></div>
            <div><dt>운영</dt><dd>{SITE.operator}</dd></div>
          </dl>

          <h2>오시는 길·문의</h2>
          <dl className="s-info">
            <div><dt>주소</dt><dd><V v={SITE.address} need="주소" /></dd></div>
            <div><dt>전화</dt><dd><V v={SITE.phone} need="전화" /></dd></div>
            <div><dt>이메일</dt><dd><V v={SITE.email} need="이메일" /></dd></div>
          </dl>
          <p className="s-note">수업은 모두 온라인으로 진행하며, 사무실 방문 상담은 미리 연락해 주세요.</p>
        </div>
      </div>
    </>
  );
}
