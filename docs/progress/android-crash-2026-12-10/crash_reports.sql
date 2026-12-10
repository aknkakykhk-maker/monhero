-- 落ちた記録を集める表(2026-12-10 r1210-027・開発部)。窓口が Supabase の SQL Editor で1回流す。
-- ゲーム(24-crash-watch.jsx)は、前回落ちていたら次の起動の8秒後に、まだ送っていない記録を1回だけ POST する。
-- 送る項目は下の列だけ(名前・ID・セーブデータは無い)。ゲームからは書くだけで、読めない(select の許可を出さない)。
-- 既存の表・保存データ・ランキングには触れない。表が無い間は、ゲームは送れずに次の起動でまた試すだけ(遊びには影響しない)。

create table if not exists public.crash_reports (
  id            bigint generated always as identity primary key,
  received_at   timestamptz not null default now(),
  crashed_at    timestamptz,
  screen        text    check (char_length(screen) <= 40),
  mode          text    check (char_length(mode) <= 40),
  played_sec    integer check (played_sec between 0 and 172800),
  mem_mb        integer check (mem_mb between 0 and 100000),
  device        text    check (char_length(device) <= 60),
  device_gb     real    check (device_gb between 0 and 1024),
  heap_limit_mb integer check (heap_limit_mb between 0 and 1000000),
  song          text    check (char_length(song) <= 60),
  build         text    check (char_length(build) <= 20)
);

alter table public.crash_reports enable row level security;

drop policy if exists crash_reports_insert on public.crash_reports;
create policy crash_reports_insert on public.crash_reports
  for insert to anon, authenticated
  with check (true);

grant insert on public.crash_reports to anon, authenticated;

-- 見るとき(窓口・SQL Editor から):
-- select crashed_at at time zone 'Asia/Tokyo' as jst, screen, played_sec/60 as min, mem_mb, device, device_gb, heap_limit_mb, song, build
--   from public.crash_reports order by crashed_at desc limit 50;
-- heap_limit_mb が 4000 前後なら 64bit 版の Chrome、1000 前後かそれ未満なら 32bit 版の見込み。
