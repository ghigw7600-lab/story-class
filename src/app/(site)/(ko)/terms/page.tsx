import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/lib/site";
import V from "../../V";

export const metadata: Metadata = { title: "이용약관" };

// 이용약관 (수강 약관)
export default function Terms() {
  return (
    <>
      <section className="s-page-head">
        <div className="s-in">
          <h1>이용약관</h1>
          <p><V v={SITE.academyName} need="학원 이름" />의 온라인 수업과 수강 관리 서비스 이용에 관한 약속입니다.</p>
        </div>
      </section>
      <div className="s-body">
        <div className="s-in s-prose">
          <h2>제1조 목적</h2>
          <p>이 약관은 <V v={SITE.academyName} need="학원 이름" />(이하 &lsquo;학원&rsquo;)이 제공하는 실시간 온라인 수업과 수강 관리 서비스의 이용 조건과 절차, 학원과 수강생의 권리·의무를 정합니다.</p>

          <h2>제2조 수강 계약</h2>
          <ul>
            <li>수강생이 텔레그램 봇으로 수강을 신청하고, 학원이 교습비 입금을 확인하면 수강 계약이 성립합니다.</li>
            <li>학원은 정원 초과, 신청 마감, 대상 수준 불일치 등의 사유로 신청을 거절할 수 있으며, 이 경우 이유를 안내하고 받은 교습비는 전액 돌려드립니다.</li>
          </ul>

          <h2>제3조 교습비</h2>
          <p>교습비는 <Link className="s-link" href="/courses">교습과정·교습비</Link>에 게시한 금액이며, 게시 금액을 넘는 금액이나 다른 경비를 받지 않습니다. 교습비는 학원 명의 계좌로만 받습니다.</p>

          <h2>제4조 환불</h2>
          <p>수업 시작 전에는 교습비 전액을, 시작 후에는 그달의 남은 기간만큼 돌려드리며, 학원법 시행령 [별표 4]의 기준보다 적게 돌려드리지 않습니다. 자세한 기준은 <Link className="s-link" href="/courses#refund">환불 기준</Link>에 게시합니다.</p>

          <h2>제5조 수업 운영</h2>
          <ul>
            <li>수업은 매일 강의실에 열리는 AI 판서 강의(원장 검수)와 문제·단어로 진행하며, 강의실 입장은 수강생 본인의 텔레그램 계정으로만 할 수 있습니다.</li>
            <li>학원은 부득이한 사정으로 수업 일정이 바뀌면 미리 텔레그램으로 알리고 보강 일정을 안내합니다.</li>
            <li>최소 개강 인원이 모이지 않으면 개강 전에 폐강할 수 있으며, 이 경우 교습비 전액을 돌려드립니다.</li>
          </ul>

          <h2>제6조 수강생의 의무</h2>
          <ul>
            <li>수업 링크와 계정을 다른 사람에게 넘기거나 공유하지 않습니다.</li>
            <li>수업 화면을 허락 없이 녹화·캡처해 배포하지 않습니다.</li>
            <li>강사와 다른 수강생에게 예의를 지키며, 수업을 방해하는 행동을 하지 않습니다.</li>
          </ul>
          <p>이를 어겨 수업 운영에 큰 지장을 주면 학원은 경고 후 수강을 제한할 수 있으며, 이 경우에도 환불 기준에 따라 남은 교습비를 돌려드립니다.</p>

          <h2>제7조 저작권</h2>
          <p>학원이 만든 수업 자료와 학습 자료의 저작권은 학원에 있습니다. 수강생은 개인 학습 목적으로만 사용할 수 있습니다.</p>

          <h2>제8조 개인정보</h2>
          <p>학원은 <Link className="s-link" href="/privacy">개인정보처리방침</Link>에 따라 수강생의 개인정보를 처리합니다.</p>

          <h2>제9조 분쟁 해결</h2>
          <p>수강과 교습비에 관한 분쟁은 먼저 학원과 협의하고, 해결되지 않으면 {SITE.office}에 조정을 요청할 수 있습니다.</p>

          <h2>부칙</h2>
          <p>이 약관은 {SITE.policyDate}부터 시행합니다.</p>
        </div>
      </div>
    </>
  );
}
