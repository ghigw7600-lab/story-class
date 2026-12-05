import type { Metadata } from "next";
import { SITE, COURSES, botLink } from "@/lib/site";
import V from "../V";
import { fee, schedule, totalHours } from "../course";

export const metadata: Metadata = { title: "교습과정·교습비·환불 기준" };

// 교습과정 · 교습비 게시 · 환불 기준 (학원의 설립·운영 및 과외교습에 관한 법률 시행령 제18조 [별표 4] 기준)
export default function Courses() {
  return (
    <>
      <section className="s-page-head">
        <div className="s-in">
          <h1>교습과정·교습비</h1>
          <p>모든 수업은 Zoom 실시간 화상 수업으로 진행합니다. 교습비는 {SITE.office}에 등록한 금액입니다.</p>
        </div>
      </section>

      <div className="s-body">
        <div className="s-in">
          <h2>교습과정과 교습비</h2>
          <div className="s-tablewrap">
            <table className="s-table">
              <thead>
                <tr><th scope="col">과정</th><th scope="col">대상</th><th scope="col">교습 내용</th><th scope="col">기간·시간</th><th scope="col">정원</th><th scope="col">교습비</th></tr>
              </thead>
              <tbody>
                {COURSES.map((c) => (
                  <tr key={c.name}>
                    <th scope="row">{c.name}</th>
                    <td>{c.target}</td>
                    <td>{c.content}</td>
                    <td><V v={schedule(c)} need="기간·시간" /><br /><span className="s-note"><V v={totalHours(c)} need="총 교습시간" /></span></td>
                    <td className="num">{c.capacity}명</td>
                    <td className="money"><V v={fee(c)} need="교습비" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="s-note">
            <li>교재비·자료비 등 기타 경비는 받지 않습니다. 학습 자료는 텔레그램 봇 자료실에서 무료로 제공합니다.</li>
            <li>게시된 교습비를 넘는 금액을 받지 않습니다.</li>
            <li>무료반은 홍보·체험용 과정이며 TOPIK 준비반이 아닙니다.</li>
          </ul>

          <h2>수강 신청과 납부</h2>
          <div className="s-prose">
            <ol>
              <li>텔레그램 봇(<a className="s-link" href={botLink()}>수강 신청 열기</a>)에서 신청을 받는 반을 고릅니다.</li>
              <li>여권 영문 이름을 입력하고 신청합니다. 전화번호는 선택 사항입니다.</li>
              <li>유료반은 학원 명의 계좌로 교습비를 보낸 뒤(국내 계좌이체 또는 해외송금) 입금 확인 사진을 봇에 올립니다.</li>
              <li>학원이 입금을 확인하면 봇으로 알림이 가고, 그때부터 [수업 들어가기]가 열립니다.</li>
            </ol>
            <p className="s-note">교습비는 학원 명의 계좌로만 받습니다. 개인 명의 계좌나 현지 대리인을 통한 납부는 받지 않습니다.</p>
          </div>

          <h2>출석과 수업 규칙</h2>
          <div className="s-prose">
            <ul>
              <li>수업 시작 30분 전부터 시작 후 10분까지 입장하면 출석, 그 뒤 수업이 끝나기 전까지는 지각으로 기록됩니다.</li>
              <li>수업 링크는 수강생 본인만 사용할 수 있으며 다른 사람에게 공유할 수 없습니다.</li>
              <li>수업 화면의 무단 녹화·배포는 금지됩니다.</li>
            </ul>
          </div>

          <h2 id="refund">환불 기준</h2>
          <div className="s-prose">
            <p>
              「학원의 설립·운영 및 과외교습에 관한 법률」 제18조와 같은 법 시행령 제18조 [별표 4]에 따라 아래와 같이 교습비를 돌려드립니다.
              환불은 사유가 생긴 날부터 5일 안에 처리합니다.
            </p>
          </div>

          <h3>수강생이 수강을 그만두는 경우</h3>
          <div className="s-tablewrap">
            <table className="s-table small">
              <thead><tr><th scope="col">교습기간 1개월 이내</th><th scope="col">돌려드리는 금액</th></tr></thead>
              <tbody>
                <tr><th scope="row">교습 시작 전</th><td>이미 낸 교습비 전액</td></tr>
                <tr><th scope="row">총 교습시간의 1/3이 지나기 전</th><td>이미 낸 교습비의 2/3</td></tr>
                <tr><th scope="row">총 교습시간의 1/2이 지나기 전</th><td>이미 낸 교습비의 1/2</td></tr>
                <tr><th scope="row">총 교습시간의 1/2이 지난 뒤</th><td>돌려드리지 않음</td></tr>
              </tbody>
            </table>
          </div>
          <p className="s-note">
            교습기간이 1개월을 넘는 경우: 그만두는 사유가 생긴 달은 위 기준으로 계산하고, 남은 달의 교습비는 전액 돌려드립니다.
            총 교습시간은 교습기간 중 실제 수업 시간을 말합니다.
          </p>

          <h3>학원 사정으로 수업을 할 수 없는 경우</h3>
          <div className="s-prose">
            <p>
              폐강, 강사 사정, 학원 등록 말소·교습 정지 등 학원 사정으로 수업을 할 수 없게 되면,
              수업을 할 수 없게 된 날부터 남은 기간의 교습비를 일할 계산해 돌려드립니다. 교습 시작 전 폐강하면 전액을 돌려드립니다.
            </p>
          </div>

          <h3>환불 신청</h3>
          <div className="s-prose">
            <p>
              텔레그램 봇 또는 이메일(<V v={SITE.email} need="이메일" />), 전화(<V v={SITE.phone} need="전화" />)로 신청할 수 있습니다.
              환불 관련 분쟁은 {SITE.office}에 조정을 요청할 수 있습니다.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
