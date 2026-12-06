# STORY Korean · TOPIK 온라인 수업 (story-class)

우즈벡·키르기스 학생 대상 TOPIK 온라인 수업 홈페이지. 주소(예정): **class.storydesk.co.kr**. 설계 원본 = claude.ai 문서 "TOPIK 온라인 수업 플랫폼 1차 설계".
**대표는 개발자가 아니다. 모든 답변·화면 문구(대표·강사용)·커밋 설명은 한국어로.** 학생 화면은 우즈벡어(라틴)·러시아어.

## 결정 (2026-11-18, 대표)
- **브랜드 이름 = STORY Korean** (부제 TOPIK Online · by STORY CONSULTING). 유학원 STORY CONSULTING과 한 가족. 나중에 나망간 오프라인 학원은 "STORY Korean o'quv markazi" 형식. "세종"·"TOPIK"만 쓰는 이름은 피함(공식 기관처럼 보임).
- 수업 봇 = **STORY Korean · @storykorean_bot** (대표가 BotFather에서 만듦, Vercel NEXT_PUBLIC_BOT_USERNAME=storykorean_bot). 토큰은 Vercel 환경변수에만 — 채팅·저장소에 두지 않음.

## 결정 (2026-11-17, 대표)
- 영상은 직접 만들지 않음 → **Zoom** (1기). 처음엔 [수업 들어가기] → Zoom 링크, 다음 단계에서 Zoom Meeting SDK로 홈페이지 안에 넣기. 12월 무료 체험반에서 **Jitsi(JaaS, 25명까지 무료)** 도 시험.
- ClassCanvas는 안 씀 (체험판 확인: 우즈벡어·러시아어 화면 없음, 알림이 카카오 기준). 가져올 것: 관심 학생 자동 추출 · 대기 업무 숫자 · 오답노트 · 월간 리포트.
- **로그인 = 텔레그램 자동 로그인** (회원가입·비밀번호 없음). 텔레그램 번호 = 학생 번호.
  - 봇에서 연 미니앱: initData 서명 확인 (`src/lib/tg.ts` verifyInitData) / 브라우저: 텔레그램 로그인 위젯 (verifyLoginWidget, BotFather `/setdomain` 필요).
  - 로그인 쿠키 = 텔레그램 번호.만료.HMAC(SESSION_SECRET), 30일, SameSite=None+Partitioned (텔레그램 웹 iframe).
- **새 수업 전용 봇** (GIECbot과 따로) — 상담방과 수업 알림이 섞이지 않게. 유학 상담 연결은 텔레그램 번호로 GIEC 전산과 이음(2단계).
- **결제 = PG 없이 시작**: 국내 학생 계좌이체 / 해외 학생 회사 계좌 해외송금 → 학생이 입금 사진 → 대표 [입금 확인] → 수업 입장 열림. 학생이 늘면 해외카드 되는 국내 PG, 현지 법인 생기면 Payme·Click. **현지인이 대신 받아 정산하는 방식(환치기)은 쓰지 않음.**
- DB는 GIEC 전산과 **따로** (Supabase 새 프로젝트 story-class, 서울).

## 기술
- **서버 지역 = 서울(icn1, vercel.json)** — Supabase가 서울이라. 기본(미국 동부)이면 DB 한 번마다 태평양을 오가서 느림 (2026-11-18).
- Next.js 15 (App Router, TS) · Supabase (Postgres + 파일 저장) · Vercel.
- **DB는 서버에서만** (service_role, `src/lib/db.ts`). 모든 표 RLS 켜고 정책 없음 → 브라우저 키로는 0건. 학생 화면도 서버가 "그 학생 것만" 골라서 보여 줌.
- `events` = 누가·언제·무엇을 (트리거로 수정·삭제 불가).
- 입금 사진 = 저장소 `proofs`(비공개), 대표 화면에서 10분 링크.
- 출석 = [수업 들어가기]를 누른 기록 (`/join/[id]`): 시작 30분 전~시작 10분 = 출석, 그 뒤~끝 = 지각, 그 밖 = 수업 외. 시간은 반 시간대(기본 타슈켄트). 대표·강사는 기록 안 함.
- 환경변수: `.env.example` (BOT_TOKEN, NEXT_PUBLIC_BOT_USERNAME, SUPABASE_SERVICE_ROLE_KEY, NEXT_PUBLIC_SUPABASE_URL, SESSION_SECRET, OWNER_IDS).
- 봇 연결: 대표가 로그인한 뒤 `/api/bot/setup` 한 번 열기 → webhook·메뉴 버튼 설정.

## 작업 방식
- 한 번에 한 기능. `npm run typecheck && npm run build` 통과 후 커밋.
- DB 변경 = 새 migration 파일 (기존 수정 금지), 대표가 Supabase SQL Editor에서 실행. 학생 실데이터는 저장소에 올리지 않음.
- 결정이 바뀌면 이 파일에 날짜와 함께 기록.
- 우즈벡어 문구(`src/lib/i18n.ts`, 봇 메시지)는 **현지인 확인 필요** — 짧고 쉬운 표준어로.

## ★ 2026-11-19 — 다음 세션은 여기서 시작
- **배포 완료**: Vercel story-class (story-class-gamma.vercel.app, 서울 icn1), Supabase story-class(서울) 0001 실행, 환경변수 6개, 봇 연결(대표 화면 맨 위 [🤖 봇 연결] = /api/bot/setup, 점검 정보 표시) → /start 정상. 대표·혜승(아이폰)으로 신청→입금 사진→입금 확인 시험 완료.
- **도메인 class.storydesk.co.kr·BotFather /setdomain은 아직** (확인 필요). 브라우저 텔레그램 로그인은 /setdomain 뒤에 됨.
- [수업 들어가기]는 미니앱에서 `Telegram.WebApp.openLink`로 텔레그램 밖에서 Zoom을 엶 (`src/components/JoinButton.tsx`, `/join/[id]?json=1`). 안 그러면 ERR_UNKNOWN_URL_SCHEME. 아이폰은 '열기' 확인 2번(정상).
- **Zoom (대표는 처음 씀)**: 반마다 회사 Zoom 계정에서 [회의 예약 → 되풀이 회의 → 고정 시간 없음]으로 만들고 링크(pwd 포함)를 반 정보에 넣음. '새 회의(즉석)'·한 번짜리 회의 링크는 끝나면/30일 뒤 죽음 → '잘못된 회의 ID'. 강사는 회사 계정으로 [시작]만. 시험(2명)은 무료, 실제 수업(3명↑)부터 Pro 월간 1개.
- **대표 계획 (11-18)**: 처음엔 신청보다 **모집에 집중** — 봇으로 그룹방에 정보글·TOPIK 기출(출처·회차 표기)을 올려 학생을 모음. 다음 작업 후보 = 그룹방 자동 글(예: 매일 오늘의 기출 1문제 → 다음 날 정답·해설).

## 채널 자동 글 (2026-11-19, 대표)
- 모집용은 그룹방 대신 **채널 + 댓글 그룹**: **TOPIK | Koreys Tilli 🇰🇷 · @storytopik** (봇 = 관리자·메시지 게시). 콘텐츠 방향: TOPIK 기출·정보, 기초 한글, K-pop 표현(가사 전문 X — 공식 MV 링크 + 표현 1~2개), 한국 음식 포스터 읽기 챌린지(댓글에 음성).
- 1차 구현: `channel_posts` 표(0002) = 문제 창고. Vercel cron 매일 13:00 UTC(타슈켄트 18시) `/api/cron/channel` → ① 12시간 지난 문제의 정답·해설(문제에 답장 + 수업 봇 버튼) ② 창고 맨 위 문제를 **퀴즈 투표**로(지문 있으면 글 먼저). 20시간 안에 올렸으면 건너뜀(중복 방지). 대표 화면 [📢 채널]: 연결 점검·창고·문제 추가·[지금 바로 올리기].
- 환경변수 추가: `CRON_SECRET`(필수 — 없으면 cron 401), `CHANNEL_ID`(선택, 기본 @storytopik).
- 기출은 **출처(회차·번호) 표기**. 시작용 `supabase/seed/channel_sample_quiz.sql` = 자체 연습문제 5개(기출 아님, 우즈벡어 해설 현지인 확인 필요).
- 다음 후보: 글 종류 늘리기(기초 한글·K-pop 표현·음식 읽기 챌린지 — 사진+글), 요일별 순서.

## 채널 소식 — 확인 후 게시 (2026-11-19, 대표)
- 대표 결정: 한국·TOPIK 소식은 **완전 자동 X, 확인 후 게시**. 흐름 = RSS 수집 → Claude 요약 초안(우즈벡어 + 대표 확인용 한국어) → 대표 [✔ 승인] → 하루 1개 게시.
- 표 `news_sources`(RSS 주소, 시작값 = 구글 뉴스 검색 RSS 4개: TOPIK·유학생 비자/정책·우즈벡 유학생·GKS) / `news_items`(url unique, status draft·approved·posted·rejected·ignored, cta class·consult). migration 0003.
- cron: `news-collect` 03:00 UTC(한국 12시) — 새 글 최대 12개만 Claude에 보냄, 초안 있으면 대표에게 봇 알림(→ /admin/news) / `news-post` 07:00 UTC(한국 16시) — 승인된 것 중 가장 오래된 1개.
- 요약 원칙(프롬프트 `src/lib/news.ts` SYSTEM): 원문에 있는 사실만, 제목만 있으면 추측 없이 짧은 소개 + 원문 링크, 문장 복사 X(저작권), 현지스타일 우즈벡어. 버튼: 원문 + (TOPIK·한국어 → 수업 봇 / 비자·입학·장학금 → @storyconsulting_bot).
- RSS 없는 곳(TOPIK 공식, 하이코리아)은 관리 화면 [링크로 직접 초안 만들기]. 정책브리핑(korea.kr) RSS는 2026-07 중단됨.
- 환경변수 추가: `ANTHROPIC_API_KEY`(필수), `ANTHROPIC_MODEL`(선택, 기본 claude-sonnet-5-5), `CONSULT_BOT_USERNAME`(선택).

## 경쟁 채널 분석 → 아침 카드·서명 (2026-11-20, 대표 "그렇게 진행")
- 분석(11-20): TOPIK ACADEMY(9.2천, 학원+컨설팅 채널 분리·매일 '오늘의 표현' 카드·PDF 조회수 최고·시험 일정형 콘텐츠), KaresTili(1.5만, 문법 카드·통계 글 반응 최고·읽기 챌린지 김밥 11-10 이미 시작), TILLO BOLA(1.7만, 개인 브랜드·무료 마라톤·반응 조건·강좌 광고 반복·판매는 사람 DM). 결론 순서: ① 오늘의 표현 카드 ② 서명·참여 투표 ③ 시험 일정 캠페인.
- ① `daily_cards`(0004, kind expression·poll, draft→approved→posted). 카드 그림 = `next/og` ImageResponse 1080², 폰트는 구글 폰트 Noto Sans KR을 글자만 잘라 받음(`src/lib/cards.ts`), 텔레그램엔 multipart sendPhoto(캡션 + 수업 봇 버튼). cron `morning` 05:00 UTC(타슈켄트 10시) 표현 1장, 화·금 투표 1개. 승인된 게 없으면 대표에게 봇 알림. 창고 < 4장(투표 < 2)이면 news-collect cron 때 Claude가 7장(4개) 자동 초안 + 알림. 대표 화면 [🌅 카드]: 그림 미리보기·고치기·승인·지금 올리기·Claude로 초안(요청 문구).
- ② 모든 채널 글 끝 서명 `SIGN`(`src/lib/channel.ts`): "🇰🇷 @storytopik — TOPIK · Koreys tili". 소식 요약 지침에 "원문의 숫자를 제목에" 추가(통계 글 반응이 가장 큼).
- Claude 호출 공통화 `src/lib/claude.ts` (claudeJSON).
- ③ 시험 일정 캠페인(0005 `exam_events`·`exam_posts`, `src/lib/exams.ts`): 대표가 [📅 시험]에 회차·장소·시험일·접수 시작/마감·성적 발표를 넣으면 morning cron이 그날 글 자동: 접수 시작 → 마감 2일 전 → D-30/14/7/3(팁) → D-1(준비물) → 당일 응원 → 다음 날 "어땠어요?" 글+투표 → 성적 발표(상담 버튼). 우즈벡어 = 고정 틀(현지인 확인 필요). 날짜는 하드코딩 X — 2027년 110회(1/10)는 국내만, 우즈벡 시행일은 공식 공지로 확인.

## 퀴즈 정답 방식 변경 (2026-11-20, 대표 "응")
- 다음 날 정답 글 **없앰** — 텔레그램 퀴즈는 누르면 바로 정답·짧은 해설(explain_short)이 보여서 다음 날 정답은 중복·채널 소음. 경쟁 채널도 문제 1개엔 안 씀(TOPIK ACADEMY는 모의고사 한 회분만 '풀어 보세요 → 다음 날 해설').
- channel cron: 월~토 = 퀴즈 1개 / **일요일(타슈켄트) = 퀴즈 쉬고 "이번 주 문제 정답·해설 모음" 1개**(`postWeeklyRecap`, status posted → answered). 대표 화면 [퀴즈 지금 올리기]·[주간 정답 모음 지금 올리기]. explain_full은 이제 참고용.
- 모의고사(한 회분)를 올릴 땐 그때만 '다음 날 해설' 방식.

## API 키 없이 시작 (2026-11-20, 대표)
- 대표 결정: **Anthropic API 키 없이 먼저 운영**, 채널 반응 보고 나중에 선불 충전 검토 (Claude Pro 사용 중 → 무료 API 크레딧 없음, 개인은 후불제 불가).
- 키 없으면 news-collect cron은 조용히 건너뜀(매일 오류 알림 X). 퀴즈·시험 캠페인·서명은 키 없이 작동.
- `supabase/seed/starter_content.sql` = Claude(대화)가 직접 쓴 표현 카드 30장·투표 8개(초안) + 퀴즈 25개(대기, 정답 위치 섞음, 자체 연습문제). 대표 화면 [🌅 카드]에 **직접 추가**·**모두 승인** 버튼.
- 창고가 떨어지면: 대표가 직접 추가하거나, 대화에서 Claude에게 다음 묶음 SQL을 요청.

## 2027 우즈벡 TOPIK 일정 (2026-11-20 조사, 대표 요청)
- 공식 접수처 = 타슈켄트 한국교육원 **topiktashkec.uz** (JS 사이트 — 내장 브라우저로 읽음). 11-20 현재 2027 회차 없음(마지막 109회 2026-11-15).
- 우즈벡 패턴(2025~26 기록): **PBT = 일요일**, 해외 5회 모두 시행(7월 회차는 타슈켄트·사마르칸트·페르가나만) / **IBT = 토요일, 3·6·9월만**(2026: 12·13·14회, 15·16회 X). 접수 = 사이트 가입(월~일) → 온라인 신청(금·토) → 교육원 방문 납부 2주, 시험 약 3달 전.
- 2027 예상(교육부 계획 2026-09-29): PBT 111(4/11)·112(5/16)·113(7/4)·114(10/17)·115(11/14), IBT 18(3/20)·19(6/12)·20(8/28, 시행 미확인). 결과일 = 한국 계획.
- 0006: `exam_events.confirmed`(false=예상 → 캠페인 자동 글 안 함)·`note`. `supabase/seed/exams_2027_uz.sql` = 위 8개를 예상으로. topiktashkec.uz 공지 나오면 접수 기간 넣고 [✔ 공식 확인함].

## 경쟁 채널 심층 분석 → 따라 하기 (2026-11-20~23, 대표 "추천 순서대로")
- 모델: @KOREAN_TOPIK_CHANNEL(1.24만, AYUPOV ISLOM) — 본채널 + 댓글 그룹 @Koreystili_grupa + TOPIK TESTLAR(기출 자료실: 회차별 문제지·듣기 음원·대본·정답 4종, 해시태그 #64_Topik #TOPIK_II #Savollar/#audio/#통합/#Javoblar, "Manba: @채널") + TTMIK(음원 재업) + **도서관 봇(구독 강제: 가입해야 메뉴 열림, 메뉴 13개 중 '개인 캐비닛 만들기')** + 광고 판매. 고정 글 = 우즈벡 시험 일정표. 조회수 1위 = 공식 시험 공지·접수 당일 실시간 중계. 댓글 = 거의 접수 질문, 운영자 무응답 → **STORY 기회: 접수 도우미 + 빠른 응답**. 교재·영화·TTMIK 재업은 저작권 문제 → 따라 하지 않음.
- ① 고정용 일정표 카드(`src/lib/schedule.ts`): exam_events로 1080×1350 그림(RASMIY/TAXMINIY 글자 배지 — 그림 안 이모지 X, 외부 fetch 필요해서), 캡션 ✅/⏳ + [Ro‘yxatdan o‘tish yordami] 버튼(봇 ?start=reg), 올리고 pinChatMessage(실패 시 직접 고정 안내). [📅 시험] 위에 미리보기·[📌 올리고 고정].
- ② 봇 도서관 + 구독 확인 + 접수 도우미(`src/lib/botflow.ts`, 0007 `library_items`·`bot_users`·`library_hit()`): /start(+source) → getChatMember로 @storytopik 구독 확인(봇 권한 문제면 막지 않음) → 안 했으면 [채널]·[✅ Tasdiqlash] → 메뉴(reply keyboard): 📚 Materiallar(분류 tests·writing·words·guide → 자료 → file_id로 다시 보냄, 다운로드 수) · 📝 Ro‘yxatdan o‘tish yordami(4단계 안내 + 다음 시험·접수일, topiktashkec.uz·상담 버튼) · 📅 TOPIK jadvali · 🎓 Onlayn darslar(미니앱) · 💬 Konsultatsiya(@storyconsulting_bot). 자료·도우미는 구독자만. **대표가 봇에 파일 + 캡션 `#tests 제목`을 보내면 저장**. webhook allowed_updates에 callback_query 추가 → 배포 후 [🤖 봇 연결] 다시 눌러야 함. 대표 화면 [📦 자료]: 봇 사용자 수·구독 수·자료 목록(이름·분류·순서·숨기기)·링크 자료 추가. 직접 만든 자료만(저작권), 공식 기출은 링크.
- 봇 한국어 화면(2026-11-23, 대표 요청 "내가 쓸 땐 한국어로"): 대표(OWNER_IDS)는 기본 한국어(메뉴: 자료실·접수 도우미·시험 일정·온라인 수업·유학 상담), `/uz` = 학생 화면(우즈벡어) 보기, `/ko` = 한국어로. 보기 설정은 bot_users.lang = 'view:uz'|'view:ko'(대표 줄은 language_code로 덮어쓰지 않음). 텔레그램 언어가 ko인 사용자도 한국어. 메뉴 버튼은 두 말 모두 알아들음. 자료 캡션(Manba)은 우즈벡어 고정.

## 자동 운영 — 대표 할 일 최소화 (2026-11-24, 대표 "진행해줘")
- 모델: **ONLINE TOPIK @onlinetopik** (19.3천, Madina Azamatovna 6급) — 하루 8~9개(시험 당일 25개), 타슈켄트 13~16시에 몰림, 평균 조회 3.6천. 조회 상위 = 시험 당일 실시간 글·인쇄용 PDF·"#51쓰기 yozib ko‘ring" 사진·합격 성적표. 수업(Zoom 월 50만 숨, "정해진 날에만 신청" 희소성)·유학원 제휴(Unique Consulting 무료 상담 신청서·생방송)·광고. 분리 채널: 사전·고급반·결과. 사람이 하는 부분(음성·동그라미 영상·생방송·잔소리)은 자동화 X.
- 0008 `settings`(auto_approve 기본 on → 창고 초안도 승인 없이 순서대로) · daily_cards 새 종류 writing(쓰기 51·52 사진, 다음 쓰기 날 모범답안을 답장으로)·tip(어휘·문법·TOPIK 요령)·question(참여 질문) · library_items.channel_posted_at · bot_users.waitlist_at.
- 하루 일정(타슈켄트): 10시 표현(+화·금 투표) · **14시** 월수금 쓰기/화목토 팁 (`/api/cron/afternoon` 09 UTC) · 18시 퀴즈(일 = 주간 정답) · **20시** 월수금토 질문 / 화 자료 소개(봇 ?start=lib_N → 구독 확인 → 파일) / 목 수업 모집(열린 반 없으면 대기 명단 ?start=wait → 대표 알림) / 첫 토요일 유학 상담 (`/api/cron/evening` 15 UTC). `src/lib/autopilot.ts`.
- 시험 캠페인 보강(`exams.ts` slot): 당일 10시 응원 · 14시 "TOPIK I 어땠어요?"+투표 · 20시 "TOPIK II 어땠어요? 51·52 답 댓글로"+투표(IBT는 한 번) · 다음 날 결과 발표일 안내 · 성적 발표 D-7·3·1.
- 창고: `supabase/seed/autopilot_content.sql` (쓰기 26·팁 26·질문 35·표현 30·투표 10·퀴즈 25, 자체 작성·기출 아님). 2주 치 밑이면 월요일 아침 대표에게 봇 알림 → 대화에서 "다음 묶음" 요청. 대표 화면 [⚙️ 자동]: 스위치·남은 날 수·일정표·다음 글 미리보기·버리기·지금 올리기.
- 대표 할 일: 상담 응대, 공식 시험 공지 뜨면 [공식 확인], (권장) 주 1회 30초 음성.
- 댓글 칸(2026-11-26): 텔레그램은 **인라인 버튼이 붙은 채널 글엔 댓글 칸을 숨김** → 댓글로 답을 받는 글(쓰기 연습·메뉴판 읽기·시험 당일 "어땠어요?")은 버튼 없이 올림 (`sendPhoto(..., null)`, exams btn "none"). 쓰기 모범답안은 다음 쓰기 날 채널에 원 문제를 인용한 답장 글로 올라감(댓글 안 아님).
- **기출 1문제 해설**(2026-11-30, 대표 "한 문제씩 잘라서 + 비공개 채널 보관"): TOPIK 문제는 저작물(무단 복제·배포 금지 안내) → 기출 PDF·MP3 **통째로 올리지 않음**. 공개 기출(topik.go.kr > 학습하기)에서 한 문제만 그림·음원 클립으로 잘라 출처(제○회·○번, NIIED) + 우리 해설. 0010 kind `past`(question=출처, tag listening·reading·writing, body_uz 풀이 요령, answer 정답·해설, asset_key=파일 이름, photo/audio_file_id). 원본은 **비공개 보관 채널**(대표가 만들고 봇 관리자 → 그 채널 글을 봇에 전달하면 settings.archive_channel 저장, 주소는 공개 X). 대표 화면 [📝 기출]: 여러 파일 한꺼번에 선택 → 하나씩 보관 채널에 올려 file_id 저장(Vercel 4.5MB 제한). 화·목 14시 문제(버튼 없음 → 댓글) + 듣기면 음원 답장, 20시 정답·해설 답장. 준비된 게 없으면 팁. `src/lib/past.ts`.
- **📣 공지**(2026-11-30, 대표): 관리 화면 [📣 공지] = 그림 카드(배지·큰 제목·한 줄, `renderAnnounce`) + 글 + 버튼(대기 명단 ?start=wait / 수업 / 상담 / 없음) + 채널 고정. 첫 공지 = **12월 무료 온라인 TOPIK반 "TEZ ORADA"**(신청일 미정 → 대기 명단만). 대표 결정: 처음엔 무료 1~2반 운영해 노하우 → 유료 전환, 무료반은 이후에도 이벤트·홍보용으로 계속(유료보다 맛보기 수준), **한국 문화·정서 수업 비중**, 대상 = **TOPIK 2급 이상**(대표가 중간중간 직접 참여 → 한국어 이해 필요), 강사 미정 → "STORY Korean 팀". `src/lib/announce.ts`.
- 재미 콘텐츠(2026-11-24, 대표 "응"): 0009 kind `fun` + url. **일요일 14시** = kpop(노래 **제목** 속 표현만 — 가사 인용 X, MV 버튼 = 유튜브 검색 링크)·drama(드라마 단골 표현)·real(교과서 vs 실제 한국어)·proverb(한국 속담 ↔ 우즈벡 속담) / **일요일 20시** = balance(밸런스 게임 투표)·food(메뉴판 그림 → 댓글에 음성으로 읽기 챌린지, `renderFood`). `supabase/seed/fun_content.sql` 23개(약 2~3달 치).

## 반 관리 탭 (2026-12-03, 대표 "추천대로 진행")
- 계기: 시험 때 만든 반이 '모집 중'으로 남아 실제 학생이 신청·입금 사진(한패스 회원 QR — 입금 영수증 아님)까지 올림. 무료반(한국 문화·정서·예절·실전 한국어, TOPIK 2~3급↑, 대표 참여)은 TOPIK 준비반이 아님. 우즈벡 강사·커리큘럼은 12월 말 예상.
- 조사(우즈벡 학원 전산 Modme·EduCRM, AlfaCRM, Teach 'n Go, Udemy·Masteriyo 기수제, 학원법 반환기준) → 기획서·개편안 와이어플로우는 claude.ai 아티팩트.
- 0011: 반 상태 6개 draft 준비(안 보임, 새 반 기본) · waitlist 대기 모집 · open 신청 받는 중 · running · closed · cancelled 폐강 / 반 칸 kind(free·paid) · track(culture·topik) · min_level · min_students · enroll_end · intro_uz/ru · memo / 수강 rejected + reason·decided_at / bot_users topik_level·want·lead_stage(new·contacted·placed·lost)·lead_note·lost_reason.
- 관리: 홈 = 오늘 할 일만 · [📚 반] 상태별 목록·경고(강사·Zoom 없음, 개강 7일 전 최소 인원 미달, 마감일 지남) · 반 화면 = 상태 바 + '다음 단계' 버튼 1개 → 확인 화면('바뀌면 일어나는 일', 신청 열기 때 맞는 관심 학생에게 봇 알림, 폐강 때 신청자 안내) · 탭 명단/출석/반 정보/기록 · [거절·안내](이유별 우즈벡어 봇 문구) · [다른 반으로] · [🙋 관심 학생](급수·원하는 수업·단계·메모·[반에 넣기]).
- 무료반 = 입금 단계 없음: 신청 → 대표가 텔레그램으로 짧게 대화해 급수 확인 → [✔ 승인]. 기본값 최소 5명·정원 12명·2급 이상. 결석 규칙(연속 2번 말없이 빠지면 자리 넘김)은 학생 카드에 표시.
- 돈 = 기수 선불 → 우즈벡 학원식 '쉼(매달 청구 멈춤)' 없음. 유료반은 3단계에서 '다음 기수로 옮기기'.
- 봇 [🎓 수업]·?start=classes: 신청 받는 반 없으면 대기 명단 → 버튼 2번(급수 · 원하는 수업) → 대표 알림. TOPIK만 원하면 자료실 안내 + 관심 학생 want=topik(TOPIK반 대기).
- 목요일 모집 글·공지 초안 문구: 'TOPIK 준비' → 무료 문화·실전 한국어반 + "TOPIK 준비반 아님". (이미 고정된 11/30 공지는 그대로 — 대표가 [📣 공지]로 새로 올려 바꿈)
- 2단계(강사 섭외 뒤): 강사 화면·출석 4종·수업 전 알림·반 복제 / 3단계(유료): 입금 기록·환불 계산·다음 기수로 옮기기·계좌 안내.

## 채널 글 → 봇 자료실 자동 연결 (2026-12-03, 대표 "자료가 꾸준히 쌓이고 채널 글과 연계되게")
- 0012 `library_items.source`(unique, 예 card:123 · quiz:45). `src/lib/libsync.ts` syncLibrary = 채널에 올라간 학습 글(표현 카드·팁·쓰기 연습·기출 1문제·퀴즈·재미 kpop/drama/real/proverb)을 자료실에 '채널 글 링크'(t.me/storytopik/메시지번호)로 넣음. 참여 질문·투표·밸런스·메뉴판은 안 넣음. cron 4개(morning·afternoon·channel·evening) 끝에 자동, 처음 돌 때 지난 글 전부 들어감. 대표 화면 [📦 자료] [지금 연결], 자동 자료는 접어 두고 ?auto=1로 보기·고치기.
- 봇 분류 화면: 최신 순 20개씩 + [Yana ➡️]. ?start=lib = 자료실 분류 바로.
- 화요일 20시 '자료 소개' → **이번 주 자료실 모음**(이번 주 들어간 글 분류별 수·제목 6개 + 아직 소개 안 한 파일 1개) + [📚 Barcha materiallar](?start=lib). 이번 주 새 것 < 3개이고 새 파일도 없으면 건너뜀. settings.last_library_post.
- 팁·재미 글 버튼: '📚 Bepul materiallar · botda'(?start=lib) → 채널 글 ↔ 봇 자료실이 서로 이어짐.

## 공지 자동 흐름 · 시험 투표 · 자체 PDF (2026-12-03, 대표 "나머지는 진행")
- 새 공지(대표가 직접 올림) = 이벤트 무료 온라인 한국어 수업(BEPUL 카드, 날짜 X, TOPIK 준비반 아님). 봄 시험 3개(IBT 18 · PBT 111 · 112) 공식 확인 완료.
- [📣 공지] **후속 글**: 공지할 때 'N일 뒤 한 번 더'를 켜면 settings.ann_follow에 예약 → 그날 20시(evening cron) 원 공지에 **답장**으로 짧은 글 + 같은 버튼. 화면에서 지금 올리기·취소.
- 반 [신청 열기] 확인 화면에 '채널에도 올리기' → 카드 "Qabul ochildi!" + 반 정보 + [Guruhga yozilish] (settings class_post:<id>). 신청 마감 1~2일 전 20시 → 그 글에 답장 "Yozilish ertaga yopiladi · N ta joy qoldi"(반마다 한 번, 자리 0이면 안 올림). `src/lib/classpost.ts`.
- [📌 일정표 올리고 고정] 뒤에 답장으로 투표 "Qaysi imtihonga topshirmoqchisiz?"(남은 시험 + Hali bilmayman).
- 자료실 PDF: 공식 기출 모음 PDF는 저작권 때문에 X → **자체 PDF**. 1호 = 쓰기 51·52 연습 26개 + 풀이법 + 모범답안 (`tools/pdf/`, HTML → Chromium PDF). 다음 후보: 표현 카드 모음, 문법·어휘 팁 모음, 유형별 풀이 요령(+topik.go.kr 링크).

## 해시태그 · 한글 파일 이름 (2026-12-03, 대표 — ONLINE TOPIK #유형별 참고)
- 채널 학습 글 끝에 검색용 해시태그(`HASHTAGS`·`tagLine`, `src/lib/channel.ts`): #오늘의표현 · #문법 · #어휘 · #TOPIK팁 · #51쓰기/#52쓰기 + #쓰기 · #기출 + #듣기/#읽기 · #KPOP · #드라마 · #실제한국어 · #속담. 화요일 자료실 모음 글 끝에 해시태그 목록.
- 봇 자료 올리기: 분류 해시태그를 한국어로도 받음(#기출·#쓰기·#어휘·#문법·#유형별 …), 나머지 해시태그는 자료 설명에 남음. 파일 이름은 한글로(예: TOPIK_II_쓰기_51-52번_연습26개_STORY.pdf).
- 참고: 구독 강제 도서관 봇은 ONLINE TOPIK이 아니라 @KOREAN_TOPIK_CHANNEL의 **@KOREAN_TOPIK_CHANNEL_BOT**. ONLINE TOPIK은 봇 대신 분리 채널(KUTUBXONA @onlinetopik_kutubxona, 도서 @Onlinetopikbook, 사전 @onlinetopiklugat, 말하기 @onlinetopikmaragi, 고급 @Onlinetopik2, 결과 @onlinetopiknatijalar) + 개인 DM @magisterkorea.

## 공개 홈페이지 — 교육청 원격학원 등록용 (2026-12-05, 대표)
- 계기: 교육청 인가(원격교습 학원 등록)에 홈페이지 필요. `/` = 공개 홈페이지, 예전 로그인 첫 화면은 **`/login`** 으로 옮김(로그인 안 된 학생은 /login으로 보냄, 위젯 실패 = /login?e=1). 미니앱(`/app`)·봇·관리 화면은 그대로.
- 페이지: `/`(소개·수업 흐름·교습과정 요약) · `/about`(설립 목적·원격교습 운영 환경·학원 정보) · `/courses`(교습과정·교습비 표·납부·출석 규칙·**환불 기준 = 학원법 시행령 별표4**, #refund) · `/teachers`(강사 인적사항) · `/privacy` · `/terms`. 코드 `src/app/(site)/`, 스타일은 `.s` 안에서만(`site.css`, 앱 globals.css와 안 섞임 — `.top` 같은 앱 클래스 이름 쓰지 말 것).
- **대표가 채울 곳 = `src/lib/site.ts` 한 파일**: 학원 명칭(임시 '스토리코리안 원격학원' — 명칭에 '학원' 필수), 대표자·사업자번호·주소·전화·이메일·개인정보 보호책임자, 과정별 기간·주당 횟수·회당 분·교습비, 강사(이름·학력·자격·경력). 빈 칸은 화면에 노란 '입력 필요'. 등록번호는 비우면 '등록 신청 중'. 다 채우면 `ready: true` → 검색 노출(그 전엔 noindex).
- 검사: `qa.py --범용` 6페이지 PASS(렌더 HTML에 CSS를 붙인 스냅숏으로 검사).

## 홈페이지 2차 — 우즈벡어 · 채널 연동 · 사업자 (2026-12-07, 대표)
- 대표 답: 교육청 제출이 주목적이지만 타깃은 우즈벡 학생 → **우즈벡어 버전 `/uz`** (한국어와 같은 구성, 메뉴에 언어 전환). 개인정보처리방침·이용약관은 **한국어만**. 우즈벡어 문구는 현지인 확인 필요.
- 연동 범위 = (가) 버튼으로 봇 연결 + (다) 채널 내용 표시. (나) 반 자동 표시·(라) 유학 상담 연결은 안 함. 첫 화면에 **다가오는 TOPIK 시험**(exam_events, 공식/예상) + **최근 채널 학습 글 6개**(library_items.source 있는 것 → t.me 링크), `src/lib/sitefeed.ts`, 1시간마다 새로 읽음(revalidate 3600). DB 실패 시 빈 안내 문구.
- 사업자: 유학원 사업자 **상호 스토리 · 232-12-43199 · 대표 최유진**에 학원업 업종 추가 → 학원 설립·운영자 = 최유진.
- 과정: **유료반 1개로 시작**, 주 3회 · 1회 50분(변동 가능), 기간·정원·금액 미정. 무료 문화반은 텔레그램 이벤트로만(홈페이지에서 뺌).
- 도메인: 실제 도메인 = **storydesk.co.kr**(가비아). 대표가 말한 storydeck.co.kr은 DNS 없음. `class.storydesk.co.kr`이 이미 이 프로젝트에 연결됨.
- 교육청 서류: 도메인 등록 확인서(가비아 출력, 등록자 명의 확인) · 서버 임대 계약서(Vercel·Supabase는 종이 계약서 없음 → 유료 플랜 영수증+약관으로 대체 가능한지 교육청 문의, Vercel Hobby는 상업용 불가 → Pro 필요) · 홈페이지 화면 출력물(내용 확정 후 PDF).
- 구조: `src/app/(site)/` — `(ko)/`·`uz/` 각 layout이 `Shell`(머리·바닥) 사용, 본문은 `views/*.tsx`(ko·uz 문구 함께). 미정 값은 여전히 `src/lib/site.ts` 한 곳.

## 유료반 커리큘럼·수업자료 자동 생성 — 조사 단계 (2026-12-07)
- 대표 결정: **TOPIK II반 · 12주 · 자료 전부**(강사용 진행표·화면 공유 자료·학생 워크시트·숙제) · 강사 = 대표, **한국어로만** 수업이 기본. 나중에 현지인 강사가 붙을 수 있게 설계(우즈벡어 설명을 별도 칸으로).
- 구조 구상(대표 제안): 주제를 채널에 1주 먼저 올림 → 다음 주 수업에서 그 주제로 수업 → 쌓이면 교재 출판·판매. 교재에는 기출 원문 X(국립국제교육원 저작권) → **자체 변형 문제**만. 채널·수업용 기출 인용(출처 표기)과 처음부터 구분해 저장.
- 경쟁 유료반 조사(공개 채널·사이트):
  - @KOREAN_TOPIK_CHANNEL(Ayupov Islom, 1.23만): TOPIK II 온라인 그룹 **주 3회(월수금 저녁) 2~2.5시간 · 월 12회 · 3~4개월**, Zoom + 텔레그램 그룹, **매 수업 녹화본을 그룹에 올림**, 범위 = 듣기 1~50 · 읽기 1~50 · 쓰기 51~54 · 관용 표현, **월 40~50만 숨**(한국 거주자 7만 원), 1~2회 수업 후 결제, 신청은 운영자 DM. 모의고사·쓰기 첨삭은 광고에 없음. 무료 PDF·초급반 광고가 조회수 최고.
  - @karestili(1.4만): 0→TOPIK I 2급, Zoom 주 3회, 서울대 한국어 1A–1B 교재, 월 40만 숨. TOPIK II반 없음.
  - Gettopik Online: 자체 앱(10분 영상 265개)+Zoom 실습, 3개월 135만~155만 숨, '6개월 보장·환불' 광고. TopikUP: 모의고사 앱(월 1.9만 숨, 텔레그램 봇).
  - 해외 참고: JAEM(서울) TOPIK II 6주 = 전략 2주 + 실전 4주, **쓰기 1:1 첨삭 4회**, "틀린 이유를 알려줌" 강조. K-Up = TOPIK II 12~20주, 쓰기 51~54 AI 첨삭, 전체 모의고사 2회.
  - 연구: 54번이 가장 어렵고 배점 최고, 개요 짜기·구조 표현(도입-전개-마무리) 훈련이 핵심.
  - 빈틈(STORY 기회): 경쟁반들은 **쓰기 첨삭·정기 모의고사·오답 분석이 없음** · 회당 2시간 이상(우리는 50분) · 판매는 사람 DM.
  - 추가 조사(12-07): **ONLINE TOPIK**(@onlinetopik, 1.92만, Madina Azamatovna 6급): TOPIK II 3~4급반 **주 3회 · 회당 2~4시간(평균 3시간)** · Zoom 실시간(녹화 언급 없음) · 월 70만~80만 숨 · 1회 수업 후 결제 · 입반 조건(TOPIK I 180+ 등)·숙제 엄격(안 하면 퇴출)·"주로 Mock" · 54번 템플릿 · 단어장 제공 · **자체 교재 판매** · 판매는 운영자 DM. Sara Korean = 공개 채널 못 찾음(대표에게 링크 요청).
- 대표 결정(12-07): 경쟁반 시간에 **엇비슷하게** 맞춤 → 제작 기준 **주 3회 × 120분**(휴식 10분, 대표 최종 확인 전 — 홈페이지 `site.ts` minutes는 아직 50) · **녹화본 제공** · 12주 뼈대 진행.
- 구조: `curriculum/plan.json`(12주) · `curriculum/wNN.json`(한 주 내용 = 채널 예습 글 6 · 수업 3회 진행표/슬라이드 순서 · 변형 문제 · 어휘 · 문법 · 숙제, 기출은 `past`에 출처와 해설만) → `python tools/class/build.py N [출력폴더]`(Chrome headless로 PDF) → 강사진행표 · 화면자료(월·수·금 16:9) · 학생워크시트 · 숙제 · 정답해설 · 채널예습글.txt · 12주_커리큘럼. 출력본 = `OneDrive\Desktop\GIEC\온라인수업자료\WNN\`.
- 수업 틀: 월 듣기 · 수 읽기 · 금 쓰기+주간 미니 테스트(20분). 첫 10~15분 = 지난주 채널 예습 글 복습 퀴즈. 듣기 변형 문제는 강사가 대본을 읽음(나중에 음성 파일). 1주차 = 제102회 듣기1·읽기1·읽기3·쓰기51 해설 + 변형 32문제.
- 다음: 대표 검수 → 봇 업로드·자동 배포(기획: 대표가 봇에 자료 업로드 → 봇이 예습 글은 채널에, 워크시트·숙제·녹화본·정답은 수강생에게 시간 맞춰). 실제 운영 전 개인정보처리방침에 '수업 녹화·제공' 넣기.

## 1단계 (2026-11-17 완료, 2026-11-18 배포)
- 학생: 처음 여권 영문 이름·전화(선택) → 반 신청 → 입금 사진 → 입금 확인되면 [Darsga kirish] (출석 기록 + Zoom). UZ/RU 바꾸기.
- 대표(/admin): 오늘 숫자(입금 확인 대기·수강 중·오늘 수업), 입금 사진 보고 [✔ 입금 확인](학생에게 봇 알림), 반 목록·만들기. 반 화면: 최근 4주 출석표(✔ △ ✕ ○·출석률), 명단·그만둠, 반 정보·Zoom 링크·강사.
- 알림: 새 신청·입금 사진 → 대표에게 봇 / 입금 확인 → 학생에게 봇.

## 다음 (2단계 후보)
- 강사 화면(내 반·출석부), 수업 10분 전·결석 알림(cron), 숙제·모의고사·자동 채점, 쓰기 Claude 첨삭 초안, 오답노트, 월간 리포트, 관심 학생 자동 추출, 유학 상담 연결(GIEC 전산 /api/bot/lead), Zoom 화면 넣기(Meeting SDK), [번호 공유] 버튼.
