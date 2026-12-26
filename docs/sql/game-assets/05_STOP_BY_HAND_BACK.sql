-- 05_STOP_BY_HAND.sql を戻す: 線(1日・31日)に届いたら、自動で「止める」と返す形へ。中身は 01_APPLY.sql の③と同じ
-- ★流す順番: 先に pages を 'all' へ戻して公開し、曲が公開物に入ったのを見てから流す(外したまま流すと、線に届いた時に曲が鳴らなくなる)
-- 表・数えた数・権限には触れない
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

-- 確かめる: 線に届いていなければ t が返る(空の知らせなので、数は増えない)
select public.game_asset_report('{}', '{}') as 読んでよい;
