-- ビートクエスト 今週のボスのランキングの点の上限を 200万 → 1000万 に上げる(2026-12-15 社長「そんな不正ないからへーきだよ」→ 選択「1000万まで上げる」)
-- 表 beat_quest_scores の制約(0〜10000000)と同じにする。深層(depth)の上限 9999 は変えない。窓口が本番へ流し済み(12/15 13時台 JST)
do $$ declare d text; begin
  select pg_get_functiondef(p.oid) into d from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname = 'beat_quest_rank_put';
  if position('then 2000000 else 9999' in d) > 0 then
    execute replace(d, 'then 2000000 else 9999', 'then 10000000 else 9999');
  end if;
end $$;
