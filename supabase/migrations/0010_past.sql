-- 0010 · 기출 1문제 해설 + 비공개 보관 채널 — 대표가 SQL Editor에서 한 번 실행
--  kind 'past': question = 출처(예: 제102회 TOPIK II 듣기 15번), tag = listening·reading·writing,
--               body_uz = 풀이 요령(우즈벡어), answer = 정답·해설(같은 날 20시 답장으로), asset_key = 파일 이름(그림·음원 짝 맞추기)
--  그림·듣기 파일은 비공개 보관 채널에 한 번 올려 두고 file_id로 다시 씀 (보관 채널 주소는 공개하지 않음)
alter table daily_cards drop constraint if exists daily_cards_kind_check;
alter table daily_cards add constraint daily_cards_kind_check
  check (kind in ('expression', 'poll', 'writing', 'tip', 'question', 'fun', 'past'));
alter table daily_cards add column if not exists asset_key     text unique;
alter table daily_cards add column if not exists photo_file_id text;
alter table daily_cards add column if not exists audio_file_id text;
