-- モンサクの試合の「重さ比べ」の結果を貯める表 public.monsuc_bout_perf を新しく作るSQL。
-- 読み取り専用: いいえ。 / 本番変更が残るか: はい。安全確認に成功した場合だけ最後に commit する。
-- 新しい表を1つ作るだけ。既存の表・列・関数・RLS・ポリシー・権限には一切触らない(alter / drop table / delete / update をしない)。
--
-- なぜ作るのか(2026-12-23 窓口): 新しい試合の演出を公開してよいかの最後の判定を、iPhone の実機で行う。
--   デバッグ設定の「試合の重さ比べ」が、同じ試合を今の演出と新しい演出で交互に流し、コマの間隔だけを1回ぶん1行で送る。
--   ・名前・ブリーダーID・セーブデータは入らない。端末ごとのでたらめなID(遊んだ記録と同じ device_key)だけ
--   ・誰でも追加と読み出しはできるが、書き換え・削除はできない
-- 片付けの目安: 実機の比べが終わり、公開の印 monsucBoutNew を入れるか決めたら、窓口がこの表ごと消す(ほかの物は使っていない)。それまでも 1人1回で4行だけ増える
-- アプリはこの表が無くても壊れない(送信が 404 になったら送らない。結果は画面と端末に残る)。

begin;

do $$
begin
  if to_regclass('public.monsuc_bout_perf') is not null then
    raise exception 'public.monsuc_bout_perf が既にあります。中身を確かめてから進めてください(このSQLは何も変えていません)';
  end if;
end $$;

create table public.monsuc_bout_perf (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  device_key text not null,
  app_build text not null default '',
  platform text not null,
  standalone boolean not null default false,
  run_id text not null,
  turn smallint not null,
  mode text not null,
  stats jsonb not null,
  schema_version smallint not null default 1,
  constraint monsuc_bout_perf_device_key_check check (device_key ~ '^[0-9a-z]{8,40}$'),
  constraint monsuc_bout_perf_app_build_check check (char_length(app_build) <= 32),
  constraint monsuc_bout_perf_platform_check check (platform in ('ios','android','other')),
  constraint monsuc_bout_perf_run_id_check check (run_id ~ '^[0-9a-z]{6,20}$'),
  constraint monsuc_bout_perf_turn_check check (turn between 1 and 8),
  constraint monsuc_bout_perf_mode_check check (mode in ('old','new')),
  constraint monsuc_bout_perf_stats_check check (jsonb_typeof(stats) = 'object' and pg_column_size(stats) <= 2048),
  constraint monsuc_bout_perf_version_check check (schema_version between 1 and 100)
);

create index monsuc_bout_perf_created_idx on public.monsuc_bout_perf (created_at);

alter table public.monsuc_bout_perf enable row level security;
create policy monsuc_bout_perf_insert on public.monsuc_bout_perf for insert to anon, authenticated with check (true);
create policy monsuc_bout_perf_select on public.monsuc_bout_perf for select to anon, authenticated using (true);
revoke all on public.monsuc_bout_perf from anon, authenticated;
grant select, insert on public.monsuc_bout_perf to anon, authenticated;

commit;

select
  (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'monsuc_bout_perf') as "列の数(11)",
  (select c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relname = 'monsuc_bout_perf') as "RLS(true)",
  (select string_agg(policyname || ':' || cmd, ', ' order by policyname) from pg_policies where schemaname = 'public' and tablename = 'monsuc_bout_perf') as "ポリシー(INSERT と SELECT だけ)";
