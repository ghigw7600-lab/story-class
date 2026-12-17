# Story TOPIK · TOPIK 온라인 수업 (story-class)

우즈벡·키르기스 학생 대상 TOPIK 온라인 수업 (브랜드 **Story TOPIK**). 주소: **class.storydesk.co.kr** (운영 중). 채널 @storytopik · 수업 봇 @storykorean_bot · 매니저 봇(대표 전용).
**대표는 개발자가 아니다. 모든 답변·화면 문구(대표·강사용)·커밋 설명은 한국어로.** 학생 화면은 우즈벡어(라틴)·러시아어.

## ★★★ 다시 전환 (2026-12-10, 대표) — 여기서 새로 만든다: Story TOPIK
- 동료 사이트(storytopik.com, 5일째 미완성) 전수검토 후 **이 저장소에서 새로 만들기**로 결정. 아래 12-09 '동료 시스템으로 진행'은 **폐기**. 채널 @storytopik · 봇 @storykorean_bot 그대로 사용(동료 채널 @storytopik1234 · @story_topik_bot은 참고만).
- 브랜드 = **Story TOPIK**. 기본 로고 = `STORY로고\STORY_TOPIK_로고\말풍선형\세로형_흰배경포함` (머리엔 가로형). 시안 = `OneDrive\Desktop\GIEC\STORY CONSULTING\스토리토픽홈페이지시안\index.html`.
- **Zoom 실시간 수업 폐기 → AI 온라인 강의**(녹화 아님): 미리 만든 음성 + 낱말 단위 타이밍 + 판서 타임라인. 플레이어는 `audio.currentTime`만 따라감(기기마다 소리·싱크 달라지는 문제 원천 차단). 표기 "AI 강의 · 원장 검수". 설명층은 우즈벡어를 **번역이 아니라 직접 쓴 문장** + 고정 용어집(현지인 1회 검수).
- 타깃 = **국내(한국) 어학당 D-4 · 2급 학생 → TOPIK II 3급** (D-2 진학 상담과 이어짐).
- 가격 동결: **Standard ₩99,000 / Premium ₩180,000** (월). 결제는 계좌이체 + 입금 사진 확인(기존 방식).
- 하루 묶음 = AI 강의(챕터 3개, 약 15분) + 문제 10 + 단어 5. 요일: 월 문법 · 화 듣기 · 수 조사·어휘 · 목 읽기 · 금 쓰기 · 토 주간평가. 한 주치를 **전 주 금요일**에 만들어 원장 검수 → **매일 19:00 KST(10:00 UTC) 자동 업로드** — 봇 1:1방 + 반별 비공개 그룹(메인 그룹 아님).
- **주 1회 실제 한국인 문제풀이**(라이브 또는 녹화 업로드) — 마케팅용 '사람 얼굴'.
- 학생 질문 (12-10 대표 정정): **봇이 대신 전달하는 방식은 쓰지 않음**(우즈벡 학생은 사람과 바로 이야기하는 걸 선호). 기본 = **반 비공개 그룹방**에서 묻고 원장이 그 방에서 답, 그룹에서 묻기 어려우면 **원장 개인 텔레그램 계정 1:1**(이탈 감수). 봇 [❓ 질문하기]·매일 수업 글·수업 화면에 두 버튼. 개인 아이디 = 관리 [📘 수업] 설정 direct_contact, 반 초대 링크 = classes.group_link.
- **12-10 완료·배포됨(main, direct_contact=story_consulting 설정함)**: 새 첫 화면 + 강의 플레이어(`src/components/LessonPlayer`) · 질문 연결(`src/lib/questions.ts` — 반 그룹방·원장 개인 계정 버튼) · 매일 수업(`src/lib/daily.ts`, 학생 `/lesson/[id]`, 관리 `/admin/lessons`, cron `/api/cron/lesson` 10:00 UTC) · SQL `0014_storytopik.sql`(대표 실행 필요). 묶음 형식 예시 = `tools/lesson/sample-2026-12-14.json`.
- **학생 화면 (12-10 대표 "그렇게 진행")**: 동료 사이트와 같은 구조 — 탭 4개 `/class` 강의실 · `/test` 모의고사(실전 CBT는 준비 중 + 토요 주간평가 모음) · `/review` 오답노트(lesson_progress.answers에서 자동) · `/my` 마이페이지(+ `/words` 단어장, `/home` 수강신청·입금은 예전 화면 그대로). 틀 = `src/app/(student)/layout.tsx`: PC 위쪽 탭 / 휴대폰(≤860px) 아래 고정 탭. 로그인한 학생은 홈 대신 강의실: 로그인 때 쿠키 `st_in`(원장 제외) → `src/middleware.ts`가 `/`·`/uz`를 `/class`로(홈 보기 = `?home=1`). 플레이어가 들은 위치를 15초마다 서버에 저장(진도율). PC 비밀번호·기기 관리·전담 선생님 변경은 텔레그램 로그인이라 안 만듦.
- **12-11 대표 "그렇게 진행"**: ① 사이트 하나 · 들어오는 사람별 첫 화면 — 봇 [📚 Darslar]/하단 [📘 강의실](키보드 web_app 버튼, 맨 윗줄) → 원장 `/admin`, 수강생 `/class`, 미결제·처음 학생은 `/class`가 홈(`/uz?home=1`)으로 보냄 → 홈 요금 버튼 = `/home`(수강신청·입금). ② 관리 위쪽 = [관리|학생 화면|홈페이지] 전환 + 묶음 5개(오늘·수업·학생·채널·설정) + 묶음 안 화면 줄(`src/app/admin/AdminTop.tsx`). 관리 첫 화면에 '승인할 매일 수업(7일 안)'. ③ 수준 테스트 `/level`·`/uz/level`(로그인 없음, 1~4급 문법·어휘 각 5문항 자체 작성 `src/lib/level.ts`, 각 급 5개 중 3개 이상이면 통과) → 결과 버튼 = 봇 `?start=lv_N` → bot_users.topik_level 기록 + 관심 학생 + 원장 알림. ④ 채널 고정 메뉴(`src/lib/channelmenu.ts`, 관리 [채널 › 채널 메뉴]에서 올리고 고정, 다음부턴 같은 글 고침): 📅 일정(봇 ?start=schedule) · 🇺🇿 topiktashkec.uz · 🇰🇷 topik.go.kr · 🧪 수준 테스트 · 📘 수업. 동료 채널(@storytopik1234)은 웹 미리보기에 글이 안 보여 4항목 원문은 확인 못 함(소개에 '무료 수준 테스트 20문항'만 확인).
- **12-11 대표 — 수강 흐름·플레이어**: ① 텔레그램 자동 연결(미니앱 initData, 이미 있음) → 수준 테스트 필수(관리 [설정 › 연락처·신청 규칙]에서 끌 수 있음, settings level_required, 결과는 봇 ?start=lv_N 로 bot_users.topik_level) → 신청 = **입금 대기 24시간**(넘기면 tick마다 dropped·reason '입금 기한(24시간) 지남'·학생 봇 안내, 다시 신청 가능) → 사진 올리면 "수강 신청 완료 · 입금 확인 중" → 원장 확인 = 수강 중. `src/lib/enroll.ts`. ② 수강 전 학생도 강의실 입장 → '아직 수강 신청된 반이 없어요'/'입금을 기다리고 있어요'(마감 시각)/'수강 신청 완료' 패널, 내 정보에 같은 상태. ③ 플레이어: 앞으로 넘기기 제한 없음(챕터 이동 자유), **나갔다 와도 마지막 위치부터**(이 기기 localStorage → 없으면 서버 watched_sec), 화면 두 번 톡 = ±10초(왼쪽/오른쪽), 10초 버튼은 작게. ④ 정원 기본 15명. ⑤ 토요 주간평가 유지, 주 1회 한국인 문제풀이 영상 = 반 비공개 그룹방, 강의 = AI 음성+판서(동영상 파일 아님). 공개 시간 = **19시 한 번에 통일**(12-11 대표), 대신 수업 화면 순서를 **① 문제 먼저 → ② 강의 → ③ 단어**로(강의 바로 보기는 작은 링크, 문제 결과의 주 버튼 = 강의 보러 가기, 강의 끝 화면 = 강의 전 점수 + 문제 다시 풀기).
- **12-11 제작 도구 보강**: 강사 목소리 = `tools/lesson/voice.json` 한 곳(환경변수로 못 바꿈, 대표가 `make.py 목소리샘플` 듣고 확정 → confirmed true) · 듣기 배역 M/F(강사와 다른 목소리) · 문장 칸 read(소리 나는 대로)·who·slow·pause · 문제 script → 듣기 음성 q1.mp3…(학생 화면에 재생 + 답한 뒤 '듣기 대본 보기') · 검사에 AI 말투(금지 표현·70자 넘는 문장·-습니다 30%↑·같은 끝맺음 4연속·'-볼까요' 3회↑)·고정 첫인사/끝인사·sources·why_ko·정답 위치 몰림·강의 속 문제 = 사전 문제와 같은 문장 금지 · **시험용(sapi) 묶음은 관리 화면이 거절**. **수업 시작 = 2026-12-21(월)** (12-16 대표). 1주차 원고 5개(월~금 12-21~25) = OneDrive `스토리토픽수업\2026-12-21_주간\원고\` — 월 원고 — **12-15 대표 피드백으로 실제 TOPIK II 읽기 1~2(빈칸)·3~4(비슷한 표현) 형식으로 다시 씀**: 문제마다 `guide`(TOPIK 지시문)+보기 4개, `[낱말]`=밑줄, 판서는 기호 요약 대신 완전한 문장.
- 제작 도구 = `tools/lesson/make.py` (새주간 → 원고 작성 → 검사 → 만들기 → 관리 화면에 묶음 JSON+mp3 올리기). 음성 `--음성 sapi`(시험) / `azure`(운영, AZURE_SPEECH_KEY·REGION). 출력 `OneDrive\Desktop\GIEC\STORY CONSULTING\스토리토픽수업\`.
- **학원 정보(site.ts)**: 학원 명칭 STORY TOPIK · 사업자번호 232-01-43199 · 대표 전화 +82-10-2865-7600 · 개인정보 보호책임자 기광우 · 강사 = 최유진 원장(정교사, 신설이라 학력·경력 줄 숨김). 원장 사진 `public/brand/director.jpg` = 실제 사진 + 복장·배경만 AI(대표 확인). 등록번호는 교육청 등록 뒤.
- **환불** = 학원 규정(시작 전 전액 · 시작 후 그달 남은 기간만큼 일할) 위 + 법정 기준 [별표 4] 아래 + "법정 기준보다 적게 돌려드리지 않음" (`/courses#refund`, 약관 제4조).
- 봇·채널 글 이름 = Story TOPIK. **무료 문화반 글(announce DRAFT·autopilot 대기 모집)만 실시간이라 Zoom 문구 유지**, 유료반 글은 '매일 19:00 onlayn dars'. OLD_SOURCE 'STORY Korean 연습문제'는 창고 매칭용이라 그대로.
- 배포 전 검사: 공개 페이지 스냅숏(CSS 붙임, 이미지 경로 상대로) → `qa.py --범용` 8페이지 PASS (2026-12-12).
- 사업자번호 = **232-01-43199** (2026-12-12 대표 확인, 예전 232-12-43199는 오타).
- **관리 학습 기록 (12-17)**: 학생 › 수강생에서 이름 → `/admin/students/[tg]`(결제 · 주차별 성적표 · 수업마다 ○✕와 틀린 문제·고른 답) · 학생 › **결제 장부** `/admin/ledger`(입금 확인 기준 달별 합계) · 수업 › 올린 수업 [문항 분석] `/admin/lessons/[id]`(문제별 맞힘 %·보기 분포·틀린 학생) · 오늘 화면 **이탈 주의**(최근 7일 수업 2일↑ 안 함 또는 4일↑ 쉼, `src/lib/report.ts`). 새 표 없음(lesson_progress.answers 사용).
- 1차 = 브랜드·홈페이지 · 강의 플레이어 · 강의 DB(0014) · 19시 자동 업로드 · 질문 흐름 · 관리자 검수. 2차 = 오답노트·토요 주간평가·성적표·반 그룹 초대/퇴장. 3차 = 라이브 알림·CBT·쓰기.

## 릴스 캠페인 (2026-12-11, 대표 "미리 봇에 넣어 두고, 릴스 올렸다고 하면 그때 같이 올라가게")
- 대표 정정: 시작 버튼은 **매니저 봇이 아니라 수업 봇(@storykorean_bot)** — 매니저 봇은 소식·재미·관심사·일자리·정부 발표 전용, TOPIK 수업 관련은 수업 봇.
- 콘텐츠 = `content/campaigns/<id>.json`(PDF 경로·캡션 · 릴스 퀴즈 정답 · 연습문제 퀴즈 · 다음 문법 예고), PDF = `public/campaign/`. 코드 `src/lib/reelcamp.ts`. 1호 = banmyeon(Grammatika 01 -(으)ㄴ/는 반면에, 다음 = Grammatika 02 -(으)ㄴ/는 대신에).
- 대표가 수업 봇에 `/reel` 또는 "릴스 올렸어" → 카드 [▶ 릴스 올렸어요 · 시작] → 즉시 PDF(채널 + 봇 자료실 파일) → 다음 날 12시 정답(PDF 글에 답장) → 일요일 빼고 4일 16시 연습문제 퀴즈(오답 해설 가림 글 포함) → 다음 날 20시 예고 (타슈켄트). 상태 = settings camp:<id>, tick마다 시간 된 단계만, 실패 3번까지 다시 시도. SQL 필요 없음.
- 인스타 릴스 업로드·고정 댓글은 대표가 직접. 우즈벡어 문구는 현지인 확인 필요.
- **인스타 댓글 → DM 자료 (12-15 대표 "스토리토픽 계정에 적용")** `src/lib/igdm.ts` + `/api/ig/webhook`: @story.topik 게시물 댓글 → 댓글 단 사람에게 비공개 답장 1통(지금 캠페인 PDF 링크 + 수업 봇 `?start=ig`) + 공개 답글. 같은 사람·같은 자료 1번, 대댓글·우리 댓글 제외. 매니저 봇 `/dm`(상태) · `/dm on|off`. 필요: SQL 0015 · Vercel `IG_APP_SECRET`·`IG_WEBHOOK_VERIFY_TOKEN` · Meta 권한 instagram_business_manage_comments·manage_messages + Webhooks(comments) + 새 토큰 `/ig` · 일반 사용자 댓글은 앱 검수(Advanced Access) 통과 뒤부터.

## 화면·디자인 작업 전 (반드시 — 2026-12-11 개편 결과를 지키기 위해)
1. **`PRODUCT.md`(누가·왜 쓰는지) · `DESIGN.md`(색·글꼴·간격 규칙) · `.impeccable/surfaces/*.md`(첫 화면 방향 계약)** 를 먼저 읽고 그대로 따른다. 새 색·새 장식·카드 남발 금지. **첫 화면 = 실제 판서 강의 + 다음 TOPIK D-day** (12-12 대표 선택, 노선도 컨셉은 홈에서 폐기 — 근거 없는 무작위 컨셉이었음). **배치 = usehallmark.com 첫 화면처럼 가운데 제목 → 실제 학생 화면 5장 부채꼴(가운데 = 재생되는 판서 강의)** (12-15 대표). 학생 화면이 바뀌면 `public/home/*.webp`도 다시 캡처. 견본 강의 = `public/lessons/topik2-reason01`(월 원고 축약, 윈도우 음성 — Azure 키 생기면 교체). **시각 디자인 = 스픽(speak.com/ko) 실측 수치를 그대로 따름(첫 화면 배치만 Hallmark)**(12-14 대표 결정: '우리만의 요소'를 새로 지으면 품질이 떨어짐 — 수치는 DESIGN.md 'Visual reference'). 새 섹션은 스픽에서 가장 비슷한 섹션을 찾아 맞춘 뒤 만든다.
2. **디자인-기본기** 스킬 로드 (색·토큰은 디자인-레퍼런스).
3. 이 화면들은 **Impeccable**(디자인 스킬 모음)로 만들었다 — 설치돼 있으면 고칠 때 `critique`·`audit`·`polish`로 검수, 새 화면은 `shape`부터. 없으면 대표에게 설치 요청.
4. 배포 전 `python "C:\Users\ghigw\코드\best-studio-kit\베스트스튜디오\qa.py" --범용 <폴더>` · 학습 자료 PDF는 **story-topik-pdf** 스킬(`tools/pdf/story-topik-pdf`).

## 기술
- **서버 지역 = 서울(icn1, vercel.json)** — Supabase가 서울이라. 기본(미국 동부)이면 DB 한 번마다 태평양을 오가서 느림 (2026-11-18).
- Next.js 15 (App Router, TS) · Supabase (Postgres + 파일 저장) · Vercel.
- **DB는 서버에서만** (service_role, `src/lib/db.ts`). 모든 표 RLS 켜고 정책 없음 → 브라우저 키로는 0건. 학생 화면도 서버가 "그 학생 것만" 골라서 보여 줌.
- `events` = 누가·언제·무엇을 (트리거로 수정·삭제 불가).
- 입금 사진 = 저장소 `proofs`(비공개), 대표 화면에서 10분 링크.
- 환경변수: `.env.example` (BOT_TOKEN, NEXT_PUBLIC_BOT_USERNAME, SUPABASE_SERVICE_ROLE_KEY, NEXT_PUBLIC_SUPABASE_URL, SESSION_SECRET, OWNER_IDS).
- 봇 연결: 대표가 로그인한 뒤 `/api/bot/setup` 한 번 열기 → webhook·메뉴 버튼 설정.

## 작업 방식
- 한 번에 한 기능. `npm run typecheck && npm run build` 통과 후 커밋.
- DB 변경 = 새 migration 파일 (기존 수정 금지), 대표가 Supabase SQL Editor에서 실행. 학생 실데이터는 저장소에 올리지 않음.
- 새 결정은 이 파일의 해당 칸을 고치고, 경위는 `docs/작업기록.md` 맨 아래에 날짜와 함께 추가. 이 파일은 200줄 안으로 유지.
- 우즈벡어 문구(`src/lib/i18n.ts`, 봇 메시지)는 **현지인 확인 필요** — 짧고 쉬운 표준어로.

## 운영 중인 시스템 지도 (세부 동작은 docs/작업기록.md에서 키워드 검색)
- **로그인** = 텔레그램 자동 로그인(`src/lib/tg.ts`, 쿠키 30일) · **결제** = PG 없이 계좌이체 + 입금 사진 → 원장 확인 (`src/lib/enroll.ts`). 현지인 대리 수금(환치기) 금지. DB는 STORY 전산(giec-crm)과 따로(Supabase story-class, 서울).
- **채널 자동 글** `src/lib/autopilot.ts` — 편성 8칸(타슈켄트 08·10·12·14·16·18·20·21시), cron early·morning·teatime·afternoon·channel·evening·night, 중복 방지 `oncePerDay`. 콘텐츠 = `content/rN.json` → `src/lib/contentsync.ts`가 창고에 한 번 넣음(SQL 불필요).
  - **콘텐츠 기준**: 지문·문제는 새로 씀(남의 교재 변형도 X) · 공공누리 1·3유형만 · 3급 목표·급수 표시 · 오답 해설 · 보기 2개가 답이 되는지 확인 · 우즈벡어 현지인 확인. **기출 원문 = 꺼 둠**(settings past_on).
  - 인라인 버튼이 붙은 채널 글은 댓글 칸이 숨겨짐 → 댓글 받을 글은 버튼 없이.
- **봇 자료실 ↔ 채널 글** 자동 연결 `src/lib/libsync.ts` · 공지 `announce.ts` · 반 모집 글 `classpost.ts` · 듣기 녹음 `/rec` `listening.ts`.
- **매니저 봇** `src/lib/manager.ts`(`/api/manager`, MANAGER_BOT_TOKEN) — 소식 승인 · 영상 → 채널/인스타 업로드(`videos.ts`). 소식 수집 = Claude 예약 작업(매일 09:40 KST, `tools/manager/README.md`). **12-15 대표 개편: 기사 말고 '요즘 소식'** — 종류 trend(요즘 한국)·job(알바)·visa·**kpop(팬이 좋아할 아이돌·K드라마, 열애·사건 X)·kfun(가벼운 한국 문화)**(12-16, love 폐지)·topik·study, 하루 2개(한국 16시 news-post · 21시 news-post2), 같은 종류 연달아 X.
- **공개 홈페이지** `src/app/(site)/` (한국어 + `/uz`), 미정 값은 `src/lib/site.ts` 한 곳, 스타일은 `site.css`(앱 globals.css와 섞지 않음). 개인정보·약관은 한국어만.
- 예전 커리큘럼 작업(`curriculum/`, `tools/class/build.py`, 12-07 "주 3회 120분" 안)은 12-10 AI 강의 전환 **이전** 것 — 다시 쓸지 대표 확인 전.
