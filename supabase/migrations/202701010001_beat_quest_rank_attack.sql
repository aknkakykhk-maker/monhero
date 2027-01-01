-- ビートクエスト ビートアタックの週ごとの順位を足す(2027-01-01 r1226-690)。種類 'attack' を足すだけ。今ある行・今週のボスと無限回廊の順位・権限は変えない
-- 流すのは窓口。先に 202612310001_beat_quest_rank_depth_week.sql を流しておく(まだなら、何も変えずに止まる)。何度流しても同じ
--   1. 表 beat_quest_scores の種類の制約に 'attack' を足す
--   2. 送る関数 beat_quest_rank_put が 'attack' を受ける。期間は週(月曜4時)、点の上限は今週のボスと同じ 1000万
--   3. 読む見え方 beat_quest_rank_attack を足す(ほかの2つと同じ形)
do $$
declare
  d text;
  a constant text := $q$v_kind not in ('boss', 'depth')$q$;
  b constant text := $q$v_cap := case when v_kind = 'boss' then 10000000 else 9999 end;$q$;
begin
  select pg_get_functiondef('public.beat_quest_rank_put(text,text,jsonb)'::regprocedure) into d;
  if position($q$v_kind not in ('boss', 'depth', 'attack')$q$ in d) = 0 then
    if position('v_period := v_week; -- 週ごと' in d) = 0 then raise exception '先に 202612310001_beat_quest_rank_depth_week.sql を流してください(何も変えていません)'; end if;
    if position(a in d) = 0 or position(b in d) = 0 then raise exception 'beat_quest_rank_put の書き方が思っていた物と違うので、何も変えていません'; end if;
    alter table public.beat_quest_scores drop constraint beat_quest_scores_shape;
    alter table public.beat_quest_scores add constraint beat_quest_scores_shape check (
      owner_id ~ '^[A-Za-z0-9_-]{1,64}$' and kind in ('boss', 'depth', 'attack')
      and (period = 'all' or period ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$')
      and length(user_name) <= 40 and boss_id ~ '^[a-z0-9_]{0,32}$' and octet_length(party::text) <= 200);
    execute replace(replace(d, a, $q$v_kind not in ('boss', 'depth', 'attack')$q$), b, $q$v_cap := case when v_kind in ('boss', 'attack') then 10000000 else 9999 end;$q$);
  end if;
end $$;

create or replace view public.beat_quest_rank_attack as
  select period, user_name, party, score, updated_at,
         rank() over (partition by period order by score desc, updated_at asc) as place
  from public.beat_quest_scores where kind = 'attack' and not hidden;
revoke all on public.beat_quest_rank_attack from anon, authenticated;
grant select on public.beat_quest_rank_attack to anon, authenticated;
