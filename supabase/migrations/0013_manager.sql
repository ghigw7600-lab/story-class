-- 0013 · STORY 매니저 봇: 영상 → 인스타 릴스(@story.topik)·텔레그램 채널, 예약 올리기 (2026-12-09)
-- 대표가 Supabase → SQL Editor 에 붙여 넣고 [Run] 한 번.
-- 소식 초안은 기존 news_items 표를 그대로 씀 (새 종류 korea = 한국 생활·일자리, kculture = K-pop·드라마·영화).

create table if not exists manager_videos (
  id                bigint generated always as identity primary key,
  owner_tg          bigint,
  tg_file_id        text not null,          -- 매니저 봇이 받은 영상 (이 봇에서만 쓸 수 있는 번호)
  tg_unique_id      text,
  file_size         bigint,
  duration          int,
  width             int,
  height            int,
  caption           text,                   -- 설명글 (비우면 기본 문구)
  to_ig             boolean not null default true,
  to_channel        boolean not null default true,
  publish_at        timestamptz,            -- 비어 있으면 '지금'
  status            text not null default 'draft'
                    check (status in ('draft', 'scheduled', 'working', 'done', 'failed', 'cancelled')),
  ig_container_id   text,
  ig_media_id       text,
  ig_permalink      text,
  channel_message_id bigint,
  storage_path      text,                   -- 인스타가 가져갈 동안만 잠깐 보관 (올린 뒤 지움)
  error             text,
  card_message_id   bigint,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index if not exists manager_videos_due on manager_videos (status, publish_at);

alter table manager_videos enable row level security;
grant all on manager_videos to service_role;
grant all on all sequences in schema public to service_role;
revoke all on manager_videos from anon, authenticated;

-- 인스타가 영상을 가져갈 임시 보관함 (비공개 — 6시간짜리 서명 링크로만)
insert into storage.buckets (id, name, public) values ('videos', 'videos', false) on conflict (id) do nothing;
