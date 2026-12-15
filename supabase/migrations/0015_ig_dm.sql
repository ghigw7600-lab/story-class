-- 0015 · 인스타 "댓글 남기면 DM으로 자료" 자동화 (2026-12-15)
-- 대표가 Supabase → SQL Editor 에 붙여 넣고 [Run] 한 번.
-- 댓글 하나 = 한 줄. 같은 댓글에 두 번 보내지 않고, 같은 사람에게 같은 자료를 두 번 보내지 않기 위한 기록 + 인스타에서 온 관심 학생 명단.

create table if not exists ig_comment_dm (
  comment_id   text primary key,            -- 인스타 댓글 번호 (같은 알림이 두 번 와도 한 번만)
  ig_user_id   text,                        -- 댓글 단 사람 (인스타 내부 번호)
  username     text,
  media_id     text,                        -- 어느 게시물(릴스)에 단 댓글인지
  comment_text text,
  campaign     text,                        -- 보낸 자료 (content/campaigns/<id>)
  status       text not null default 'new'
               check (status in ('new', 'sent', 'skipped', 'failed')),
  note         text,                        -- 건너뛴 이유·오류
  created_at   timestamptz not null default now()
);
create index if not exists ig_comment_dm_user on ig_comment_dm (ig_user_id, campaign);

alter table ig_comment_dm enable row level security;
grant all on ig_comment_dm to service_role;
revoke all on ig_comment_dm from anon, authenticated;
