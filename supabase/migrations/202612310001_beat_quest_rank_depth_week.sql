-- ビートクエスト 無限回廊の順位を週ごとにする(2026-12-31 r1226-692)。送る関数 beat_quest_rank_put だけを直す。表・見え方・権限・今ある行は変えない
-- 流すのは窓口。何度流しても同じ。今の本番の関数の本文を読んで2か所だけ置きかえるので、ほかの直し(点の上限など)は残る。書き方が違って置きかえられない時は、何も変えずに止まる
--   1. 深さ(depth)の期間を、通し('all')から週(月曜4時)に替える
--   2. 端末が付けた週(period)の確かめを、深さにも使う(今週か、またいで1時間以内の先週だけ受ける)
do $$
declare
  d text;
  a constant text := $q$v_period := case when v_kind = 'boss' then v_week else 'all' end;$q$;
  b constant text := $q$if v_kind = 'boss' and v_want is not null then$q$;
begin
  select pg_get_functiondef('public.beat_quest_rank_put(text,text,jsonb)'::regprocedure) into d;
  if position('v_period := v_week; -- 週ごと' in d) > 0 then return; end if;
  if position(a in d) = 0 or position(b in d) = 0 then raise exception 'beat_quest_rank_put の書き方が思っていた物と違うので、何も変えていません'; end if;
  execute replace(replace(d, a, 'v_period := v_week; -- 週ごと'), b, 'if v_want is not null then');
end $$;
