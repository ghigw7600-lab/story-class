-- 0012 · 채널 글 → 봇 자료실 자동 연결 (2026-12-03, 대표 "자료가 꾸준히 쌓이고 채널 글과 연계되게")
-- 대표가 Supabase → SQL Editor 에 붙여 넣고 [Run] 한 번.
-- 채널에 올라간 학습 글(표현 카드·팁·쓰기 연습·기출 해설·퀴즈·재미 표현)을 자료실에 '채널 글 링크'로 자동 등록.
-- source = 어디서 왔는지 (예: card:123 · quiz:45) — 같은 글이 두 번 들어가지 않게 unique.
alter table library_items add column if not exists source text;
create unique index if not exists library_items_source on library_items (source);  -- 빈 값(직접 넣은 자료)은 여러 개 가능
create index if not exists library_items_created on library_items (created_at desc);
