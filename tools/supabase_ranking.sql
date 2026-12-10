-- 데일리 챌린지 일일 랭킹 — Supabase 설정
-- 1) https://supabase.com 에서 무료 프로젝트를 만든다 (지역: Northeast Asia (Seoul) 추천)
-- 2) 왼쪽 메뉴 SQL Editor → 이 파일 내용을 붙여 넣고 Run
-- 3) Project Settings → API(또는 Data API)에서 'Project URL'과 'anon public' 키를 복사해 Claude에게 전달
--    (anon 키는 공개해도 되는 키입니다. service_role 키는 절대 공유하지 마세요)

create table if not exists public.scores (
  id bigint generated always as identity primary key,
  day date not null,
  board text not null check (board ~ '^[a-z0-9:]{2,20}$'),
  device text not null check (char_length(device) between 8 and 64),
  nick text not null check (char_length(nick) between 1 and 10),
  ms integer not null check (ms between 1000 and 7200000),
  created_at timestamptz not null default now(),
  unique (day, board, device)
);

create index if not exists scores_day_board_ms on public.scores (day, board, ms);

alter table public.scores enable row level security;

-- 누구나 랭킹을 볼 수 있음
drop policy if exists "scores_read" on public.scores;
create policy "scores_read" on public.scores for select using (true);

-- 오늘·어제(한국 시간) 기록만 새로 올릴 수 있음. 수정·삭제는 불가
drop policy if exists "scores_insert" on public.scores;
create policy "scores_insert" on public.scores for insert with check (
  day between ((now() at time zone 'Asia/Seoul')::date - 1) and (now() at time zone 'Asia/Seoul')::date
);
