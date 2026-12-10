-- 0014 · Story TOPIK: 매일 AI 강의 묶음 · 학습 기록 · 학생 질문 (2026-12-10)
-- 대표가 Supabase → SQL Editor 에 붙여 넣고 [Run] 한 번. 여러 번 실행해도 안전.

-- ① 하루 수업 묶음 = AI 판서 강의 + 문제 10 + 단어 5 (전 주 금요일에 만들어 원장 검수 → 그날 19:00 KST 자동 업로드)
create table if not exists daily_lessons (
  id            bigint generated always as identity primary key,
  publish_date  date not null unique,          -- 올라갈 날 (한국 날짜)
  kind          text not null default 'grammar'
                check (kind in ('grammar', 'listening', 'particles', 'reading', 'writing', 'test', 'live')),
  title_ko      text not null,
  title_uz      text,
  lesson        jsonb,                          -- 강의 (src/lib/lesson.ts 형식: chapters·events·audio 경로)
  questions     jsonb not null default '[]',    -- [{q, choices[4], answer, why_uz}] × 10
  words         jsonb not null default '[]',    -- [{ko, uz, ex_ko, ex_uz}] × 5
  status        text not null default 'draft'
                check (status in ('draft', 'approved', 'posted', 'skipped')),
  reviewed_by   bigint,                         -- 검수한 대표 텔레그램 번호
  reviewed_at   timestamptz,
  posted_at     timestamptz,
  post_note     text,                           -- 올린 결과 (보낸 학생 수·실패 등)
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists daily_lessons_due on daily_lessons (status, publish_date);

-- ② 학생별 학습 기록 (강의 끝까지 봄 · 문제 점수)
create table if not exists lesson_progress (
  tg_id         bigint not null,
  lesson_id     bigint not null references daily_lessons(id) on delete cascade,
  watched_sec   int not null default 0,
  finished      boolean not null default false,
  score         int,                            -- 문제 10개 중 맞힌 수
  answers       jsonb,                          -- [고른 번호, …] — 오답노트(2차)에 씀
  updated_at    timestamptz not null default now(),
  primary key (tg_id, lesson_id)
);

-- ③ 학생 질문 — 봇 1:1 대화방에서만 받음 (채널·그룹 아님) → 매니저 봇 카드 [답하기] → 답이 학생 1:1방으로
create table if not exists student_questions (
  id            bigint generated always as identity primary key,
  tg_id         bigint not null,
  name          text,
  username      text,
  kind          text not null default 'text' check (kind in ('text', 'photo', 'voice', 'other')),
  body          text,                           -- 질문 글 (사진·음성이면 캡션)
  file_id       text,                           -- 수업 봇이 받은 파일 번호 (수업 봇에서만 쓸 수 있음)
  status        text not null default 'open' check (status in ('open', 'answered', 'closed')),
  answer        text,
  answered_by   bigint,
  answered_at   timestamptz,
  card_message_id bigint,                       -- 매니저 봇 카드 (답한 뒤 '답함'으로 고침)
  created_at    timestamptz not null default now()
);
create index if not exists student_questions_open on student_questions (status, created_at);

alter table daily_lessons enable row level security;
alter table lesson_progress enable row level security;
alter table student_questions enable row level security;
grant all on daily_lessons, lesson_progress, student_questions to service_role;
grant all on all sequences in schema public to service_role;
revoke all on daily_lessons, lesson_progress, student_questions from anon, authenticated;

-- ④ 반별 비공개 텔레그램 그룹 (매일 수업이 여기에도 올라감 — 메인 그룹 아님). 봇을 그 그룹 관리자로 넣고 번호를 관리 화면에 적음
alter table classes add column if not exists group_chat_id bigint;

-- 강의 음성 보관함 (공개 읽기 — 주소가 길고 추측 불가. 유료 보호가 필요해지면 2차에서 서명 링크로)
insert into storage.buckets (id, name, public) values ('lessons', 'lessons', true) on conflict (id) do nothing;
