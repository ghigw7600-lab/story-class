-- 0011 · 반 관리 탭 (2026-12-03, 대표 "추천대로 진행")
-- 대표가 Supabase → SQL Editor 에 붙여 넣고 [Run] 한 번.
--  ① 반 상태 6개: draft 준비(안 보임) · waitlist 대기 모집 · open 신청 받는 중 · running 수업 중 · closed 끝남 · cancelled 폐강
--     새 반은 '준비'로 시작 (만들자마자 학생에게 보이던 문제 해결)
--  ② 반 칸 추가: 무료/유료 · 성격(문화·회화 / TOPIK) · 대상 급수 · 최소 개강 인원 · 신청 마감일 · 학생용 소개(우즈벡어·러시아어) · 대표 메모
--  ③ 수강 상태 'rejected'(거절·안내) + 이유·처리 시각
--  ④ 관심 학생(대기 명단): 급수 · 원하는 수업 · 단계 · 메모

-- ① 반 상태
alter table classes drop constraint if exists classes_status_check;
alter table classes add constraint classes_status_check
  check (status in ('draft', 'waitlist', 'open', 'running', 'closed', 'cancelled'));
alter table classes alter column status set default 'draft';

-- ② 반 칸
alter table classes add column if not exists kind         text not null default 'paid' check (kind in ('free', 'paid'));
alter table classes add column if not exists track        text not null default 'culture' check (track in ('culture', 'topik'));
alter table classes add column if not exists min_level    int;            -- 대상 TOPIK 급수 (예: 2 = 2급 이상)
alter table classes add column if not exists min_students int;            -- 최소 개강 인원
alter table classes add column if not exists enroll_end   date;           -- 신청 마감일 (지나면 학생 화면에서 신청 닫힘)
alter table classes add column if not exists intro_uz     text;           -- 학생에게 보일 소개
alter table classes add column if not exists intro_ru     text;
alter table classes add column if not exists memo         text;           -- 대표 메모 (학생에게 안 보임)

-- ③ 수강 상태
alter table enrollments drop constraint if exists enrollments_status_check;
alter table enrollments add constraint enrollments_status_check
  check (status in ('applied', 'proof', 'active', 'dropped', 'rejected'));
alter table enrollments add column if not exists reason     text;        -- 그만둠·거절 이유
alter table enrollments add column if not exists decided_at timestamptz;

-- ④ 관심 학생
alter table bot_users add column if not exists topik_level text check (topik_level in ('0', '1', '2', '3', '4')); -- 4 = 4급 이상
alter table bot_users add column if not exists want        text check (want in ('culture', 'topik', 'both'));
alter table bot_users add column if not exists lead_stage  text not null default 'new' check (lead_stage in ('new', 'contacted', 'placed', 'lost'));
alter table bot_users add column if not exists lead_note   text;
alter table bot_users add column if not exists lost_reason text;
