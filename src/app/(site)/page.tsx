import Link from "next/link";
import { SITE, COURSES, BOT, botLink } from "@/lib/site";
import V from "./V";
import { fee, schedule } from "./course";

// 공개 홈페이지 첫 화면 (2026-12-05, 교육청 원격학원 등록용 + 학생 안내)
export default function Home() {
  return (
    <>
      <section className="s-hero">
        <div className="s-in">
          <div>
            <p className="s-eyebrow">우즈베키스탄·키르기스스탄 학생을 위한 원격학원</p>
            <h1>실시간 온라인<br /><span style={{ whiteSpace: "nowrap" }}>한국어·TOPIK 수업</span></h1>
            <p className="lead">
              {SITE.brand}는 Zoom 실시간 수업으로 한국어와 TOPIK을 가르칩니다.
              수강 신청, 출석, 수업 안내는 텔레그램 하나로 이어집니다.
            </p>
            <div className="s-cta">
              <a className="s-btn primary" href={botLink()}>텔레그램으로 수강 신청</a>
              <Link className="s-btn" href="/courses">교습과정·교습비 보기</Link>
            </div>
          </div>
          <dl className="s-facts">
            <div><dt>수업 방식</dt><dd>Zoom 실시간 화상 수업</dd></div>
            <div><dt>반 정원</dt><dd>반당 최대 12명</dd></div>
            <div><dt>신청·출석</dt><dd>텔레그램 봇 @{BOT} · 자동 출석 기록</dd></div>
            <div><dt>운영</dt><dd>{SITE.operator} (한국 유학 컨설팅)</dd></div>
          </dl>
        </div>
      </section>

      <div className="s-lang">
        <div className="s-in">
          <span>O‘zbekcha · Русский</span>
          <a className="s-link" href={botLink()}>Botni ochish · Открыть бот</a>
        </div>
      </div>

      <section className="s-sec" aria-labelledby="flow">
        <div className="s-in">
          <div className="s-sec-head">
            <h2 id="flow">수업은 이렇게 진행됩니다</h2>
            <p>학생은 회원가입이나 비밀번호 없이 텔레그램 계정으로 신청부터 수업 입장까지 할 수 있습니다.</p>
          </div>
          <ol className="s-steps">
            <li>
              <h3>반 선택·신청</h3>
              <p>텔레그램 봇에서 신청을 받는 반을 고르고, 여권 영문 이름을 입력해 신청합니다.</p>
            </li>
            <li>
              <h3>수강 확정</h3>
              <p>유료반은 교습비 입금이 확인되면, 무료반은 한국어 수준을 확인한 뒤 확정됩니다.</p>
            </li>
            <li>
              <h3>실시간 수업</h3>
              <p>수업 시간에 [수업 들어가기]를 누르면 Zoom 수업에 입장하고, 출석이 자동으로 기록됩니다.</p>
            </li>
            <li>
              <h3>복습·시험 준비</h3>
              <p>텔레그램 채널과 봇 자료실에서 기출 해설, 쓰기 연습, 시험 일정 안내를 받습니다.</p>
            </li>
          </ol>
        </div>
      </section>

      <section className="s-sec alt" aria-labelledby="courses">
        <div className="s-in">
          <div className="s-sec-head">
            <h2 id="courses">교습과정</h2>
            <p>교습비는 관할 교육지원청에 등록한 금액이며, 게시된 금액 외에 다른 비용을 받지 않습니다.</p>
          </div>
          <div className="s-courses">
            {COURSES.map((c) => (
              <div className="s-course" key={c.name}>
                <div>
                  <h3>{c.name}</h3>
                  <p className="meta">대상 {c.target} · 정원 {c.capacity}명</p>
                </div>
                <p className="desc">{c.content}</p>
                <p className="fee">
                  <V v={fee(c)} need="교습비" />
                  <small><V v={schedule(c)} need="기간·시간" /></small>
                </p>
              </div>
            ))}
          </div>
          <p className="s-more">
            <Link className="s-link" href="/courses">교습과정 상세와 환불 기준 보기</Link>
          </p>
        </div>
      </section>

      <section className="s-sec" aria-labelledby="why">
        <div className="s-in">
          <div className="s-sec-head">
            <h2 id="why">학습 지원</h2>
          </div>
          <div className="s-split">
            <div>
              <h3>한국 유학까지 이어지는 수업</h3>
              <p>
                운영사 {SITE.operator}는 중앙아시아 학생의 한국 대학 어학연수(D-4)·학위과정(D-2) 진학을 돕는 유학 컨설팅 회사입니다.
                수업에서 유학 생활에 필요한 한국어와 예절도 함께 다룹니다.
              </p>
            </div>
            <div>
              <h3>TOPIK 시험 일정과 접수 안내</h3>
              <p>
                타슈켄트 한국교육원 공지를 기준으로 시험 일정, 접수 기간, 준비물을 텔레그램 채널
                <a className="s-link" href={`https://t.me/${SITE.telegramChannel}`}> @{SITE.telegramChannel}</a>에서 미리 알려 드립니다.
              </p>
            </div>
            <div>
              <h3>자체 제작 학습 자료</h3>
              <p>
                쓰기 51·52번 연습, 기출 문제 해설, 오늘의 표현 카드를 직접 만들어 봇 자료실에 모아 둡니다.
                기출 문제는 출처(회차·번호)를 밝히고 한 문제씩 해설합니다.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
