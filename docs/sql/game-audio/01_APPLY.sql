-- 音源の置き場(公開バケット game-audio)と、読み出しの量の見張り。資料: docs/spec/AUDIO_STORAGE.md
-- 足すだけ。cloud-saves・ランキング・セーブデータの表と権限には触れない。何度流しても同じ結果になる
begin;

-- ① 置き場。読むのは誰でも・書くのはサーバーの鍵だけ(storage.objects に game-audio の権限を足さない=ゲームからは書けない・一覧も見えない)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('game-audio', 'game-audio', true, 31457280, array['audio/mpeg'])
on conflict (id) do nothing;

-- ② 読んだ数(1日・結果ごとに1行。だれが・どの端末かは入れない)
create table if not exists public.game_audio_reads (
  day date not null,
  result text not null check (result in ('ok', 'timeout', 'http', 'net', 'hash')),
  reads bigint not null default 0,
  bytes bigint not null default 0,
  primary key (day, result)
);
create table if not exists public.game_audio_state (
  id boolean primary key default true check (id),
  on_air boolean not null default true,        -- false にすると、ゲームは次に知らせたあと GitHub Pages へ戻る
  limit_gb numeric not null default 200        -- 直近31日の読み出しがここまで来たら自動で戻る(250GB の8割)
);
insert into public.game_audio_state (id) values (true) on conflict (id) do nothing;
alter table public.game_audio_reads enable row level security;
alter table public.game_audio_state enable row level security;
revoke all on public.game_audio_reads, public.game_audio_state from public, anon, authenticated;

-- ③ ゲームが読んだ数を知らせる口。大きさは置き場の実物から引く(ゲームの言い値を使わない)。返事は「まだ Supabase から読んでよいか」
create or replace function public.game_audio_report(p_ok text[], p_ng text[])
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  v_day date := (now() at time zone 'Asia/Tokyo')::date;
  v_ok boolean;
begin
  if coalesce(cardinality(p_ok), 0) <= 200 and coalesce(cardinality(p_ng), 0) <= 200 then
    insert into public.game_audio_reads as r (day, result, reads, bytes)
    select v_day, 'ok', count(*), coalesce(sum((o.metadata->>'size')::bigint), 0)
      from unnest(p_ok) as k join storage.objects o on o.bucket_id = 'game-audio' and o.name = 'v1/' || k || '.mp3'
    having count(*) > 0
    on conflict (day, result) do update set reads = r.reads + excluded.reads, bytes = r.bytes + excluded.bytes;
    insert into public.game_audio_reads as r (day, result, reads)
    select v_day, n, count(*) from unnest(p_ng) as n where n in ('timeout', 'http', 'net', 'hash') group by n
    on conflict (day, result) do update set reads = r.reads + excluded.reads;
  end if;
  select s.on_air and coalesce((select sum(bytes) from public.game_audio_reads where day > v_day - 31), 0) < s.limit_gb * 1000000000
    into v_ok from public.game_audio_state s;
  return coalesce(v_ok, false);
end $$;
revoke all on function public.game_audio_report(text[], text[]) from public;
grant execute on function public.game_audio_report(text[], text[]) to anon, authenticated;

-- ④ audio-sync を呼ぶ合言葉。値は DB の中で乱数から作り、どこにも出さない
do $$ begin
  if not exists (select 1 from vault.decrypted_secrets where name = 'audio_sync_token') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'audio_sync_token', '音源を写す audio-sync を呼ぶ合言葉');
  end if;
end $$;
create or replace function public.audio_sync_token_ok(p_token text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from vault.decrypted_secrets where name = 'audio_sync_token' and decrypted_secret = p_token);
$$;
revoke all on function public.audio_sync_token_ok(text) from public, anon, authenticated;
grant execute on function public.audio_sync_token_ok(text) to service_role;

-- ⑤ audio-sync を呼ぶ口(窓口が SQL から・あとで定期の実行から)。mode は check / trial / all だけ
create or replace function public.audio_sync_call(p_mode text)
returns bigint language plpgsql security definer set search_path = '' as $$
begin
  if p_mode is null or p_mode not in ('check', 'trial', 'all') then raise exception 'mode'; end if;
  return net.http_post(
    url := 'https://zrzevudkbgtxlbvmuziy.supabase.co/functions/v1/audio-sync',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-cron-token', (select decrypted_secret from vault.decrypted_secrets where name = 'audio_sync_token')),
    body := jsonb_build_object('mode', p_mode),
    timeout_milliseconds := 140000);
end $$;
revoke all on function public.audio_sync_call(text) from public, anon, authenticated;

commit;

-- 確かめる(読むだけ)
select id, public, file_size_limit, allowed_mime_types from storage.buckets order by id;                       -- cloud-saves は public=false のまま
select policyname, cmd, roles, qual, with_check from pg_policies where schemaname = 'storage' order by 1;       -- game-audio に書ける行・バケットを絞っていない行が無いこと
select has_function_privilege('anon', 'public.audio_sync_call(text)', 'execute') as anon_call,                 -- false
       has_function_privilege('anon', 'public.audio_sync_token_ok(text)', 'execute') as anon_token,            -- false
       has_function_privilege('anon', 'public.game_audio_report(text[],text[])', 'execute') as anon_report;    -- true
