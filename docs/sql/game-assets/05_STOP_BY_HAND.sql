-- 曲を公開物から外す時(13-asset-source.jsx の pages を 'few' にして公開する直前)に流す。窓口が流す。資料: docs/spec/ASSET_STORAGE.md
-- 変わるのは、ゲームへの返事だけ: 線(1日・31日)では止めず、on_air を切った時だけ「止める」と返す。数はこれまでどおり数える
-- 表・数えた数・権限には触れない。何度流しても同じ結果になる。戻すのは 05_STOP_BY_HAND_BACK.sql(01_APPLY.sql を流し直しても、返事は元に戻る)
create or replace function public.game_asset_report(p_ok text[], p_ng text[])
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  v_day date := (now() at time zone 'Asia/Tokyo')::date;
  v_state public.game_asset_state;
  v_cap bigint;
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
  return v_state.on_air;
end $$;

-- 確かめる: t・t が返る(空の知らせなので、数は増えない)
select public.game_asset_report('{}', '{}') as 読んでよい, (select on_air from public.game_asset_state) as on_air;
