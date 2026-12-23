-- 音源(あとで絵・動画も)の置き場(公開バケット game-assets)と、読み出しの量の見張り。資料: docs/spec/ASSET_STORAGE.md
-- 名前が古い版(game-audio)を先に流してある所では、00_FROM_GAME_AUDIO.sql を先に流す
-- 足すだけ。cloud-saves・ランキング・セーブデータの表と権限には触れない。何度流しても同じ結果になる
begin;

-- ① 置き場。読むのは誰でも・書くのはサーバーの鍵だけ(storage.objects に game-assets の権限を足さない=ゲームからは書けない・一覧も見えない)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('game-assets', 'game-assets', true, 31457280, array['audio/mpeg'])
on conflict (id) do nothing;

-- ② 読んだ数(1日・結果ごとに1行。だれが・どの端末かは入れない)
create table if not exists public.game_asset_reads (
  day date not null,
  result text not null check (result in ('ok', 'timeout', 'http', 'net', 'hash')),
  reads bigint not null default 0,
  bytes bigint not null default 0,
  primary key (day, result)
);
create table if not exists public.game_asset_state (
  id boolean primary key default true check (id),
  on_air boolean not null default true,        -- false にすると、ゲームは次に知らせたあと GitHub Pages へ戻る
  limit_gb numeric not null default 100,       -- 直近31日の読み出しがここまで来たら自動で戻る(組織全体の枠 250GB の4割。残りはランキングなど、ほかの読み出しと数え漏れの分)
  day_limit_gb numeric not null default 10     -- 1日に足す量の天井。ここまで来たら、その日だけ戻る(嘘の知らせを続けても、31日の上限までは10日かかる)
);
insert into public.game_asset_state (id) values (true) on conflict (id) do nothing;
alter table public.game_asset_reads enable row level security;
alter table public.game_asset_state enable row level security;
revoke all on public.game_asset_reads, public.game_asset_state from public, anon, authenticated;

-- ③ ゲームが読んだ数を知らせる口。大きさは置き場の実物から引く(ゲームの言い値を使わない)。返事は「まだ Supabase から読んでよいか」
--   誰でも呼べるので: 1回の知らせは40本まで(ゲームが送る上限と同じ)・同じ物は1つに数える・1日に足す量に天井
create or replace function public.game_asset_report(p_ok text[], p_ng text[])
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  v_day date := (now() at time zone 'Asia/Tokyo')::date;
  v_state public.game_asset_state;
  v_cap bigint;
  v_today bigint;
  v_month bigint;
begin
  select * into v_state from public.game_asset_state;
  if not found then return false; end if;
  v_cap := (v_state.day_limit_gb * 1000000000)::bigint;
  if coalesce(cardinality(p_ok), 0) <= 40 and coalesce(cardinality(p_ng), 0) <= 40 then
    insert into public.game_asset_reads as r (day, result, reads, bytes)
    select v_day, 'ok', count(*), least(coalesce(sum((o.metadata->>'size')::bigint), 0), v_cap)
      from (select distinct unnest(p_ok) as name) k
      join storage.objects o on o.bucket_id = 'game-assets' and o.name = 'v1/' || k.name
    having count(*) > 0
    on conflict (day, result) do update set reads = r.reads + excluded.reads, bytes = least(r.bytes + excluded.bytes, v_cap);
    insert into public.game_asset_reads as r (day, result, reads)
    select v_day, n, count(*) from unnest(p_ng) as n where n in ('timeout', 'http', 'net', 'hash') group by n
    on conflict (day, result) do update set reads = r.reads + excluded.reads;
  end if;
  select coalesce(sum(bytes) filter (where day = v_day), 0), coalesce(sum(bytes), 0) into v_today, v_month
    from public.game_asset_reads where day > v_day - 31;
  return v_state.on_air and v_today < v_cap and v_month < v_state.limit_gb * 1000000000;
end $$;
revoke all on function public.game_asset_report(text[], text[]) from public;
grant execute on function public.game_asset_report(text[], text[]) to anon, authenticated;

-- ④ asset-sync を呼ぶ合言葉。値は DB の中で乱数から作り、どこにも出さない
do $$ begin
  if not exists (select 1 from vault.decrypted_secrets where name = 'asset_sync_token') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'asset_sync_token', '音源を写す asset-sync を呼ぶ合言葉');
  end if;
end $$;
create or replace function public.asset_sync_token_ok(p_token text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from vault.decrypted_secrets where name = 'asset_sync_token' and decrypted_secret = p_token);
$$;
revoke all on function public.asset_sync_token_ok(text) from public, anon, authenticated;
grant execute on function public.asset_sync_token_ok(text) to service_role;

-- ⑤ asset-sync を呼ぶ口(窓口が SQL から・あとで定期の実行から)。mode は check / trial / all だけ
create or replace function public.asset_sync_call(p_mode text)
returns bigint language plpgsql security definer set search_path = '' as $$
begin
  if p_mode is null or p_mode not in ('check', 'trial', 'all') then raise exception 'mode'; end if;
  return net.http_post(
    url := 'https://zrzevudkbgtxlbvmuziy.supabase.co/functions/v1/asset-sync',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-cron-token', (select decrypted_secret from vault.decrypted_secrets where name = 'asset_sync_token')),
    body := jsonb_build_object('mode', p_mode),
    timeout_milliseconds := 140000);
end $$;
revoke all on function public.asset_sync_call(text) from public, anon, authenticated;

commit;

-- 確かめる(読むだけ)
select id, public, file_size_limit, allowed_mime_types from storage.buckets order by id;                       -- cloud-saves は public=false のまま
select policyname, cmd, roles, qual, with_check from pg_policies where schemaname = 'storage' order by 1;       -- game-assets に書ける行・バケットを絞っていない行が無いこと
select has_function_privilege('anon', 'public.asset_sync_call(text)', 'execute') as anon_call,                 -- false
       has_function_privilege('anon', 'public.asset_sync_token_ok(text)', 'execute') as anon_token,            -- false
       has_function_privilege('anon', 'public.game_asset_report(text[],text[])', 'execute') as anon_report;    -- true
