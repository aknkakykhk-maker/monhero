-- RANKINGS_SCORE_WIDE_APPLY.sql(戻した後は ROLLBACK)の後の確かめ(r1226-089)。読むだけ。名前・IDは出ない
with recursive deps as (
  select 'public.rankings'::regclass::oid as oid, 0 as depth
  union
  select r.ev_class, deps.depth + 1 from deps
    join pg_depend d on d.refclassid = 'pg_class'::regclass and d.refobjid = deps.oid and d.classid = 'pg_rewrite'::regclass
    join pg_rewrite r on r.oid = d.objid
   where r.ev_class <> deps.oid and deps.depth < 20
), v as (select distinct c.* from deps join pg_class c on c.oid = deps.oid where deps.depth > 0)
select * from (values
  (1, '点の型(適用の後は numeric・戻した後は bigint)', (select format_type(atttypid, atttypmod) from pg_attribute where attrelid = 'public.rankings'::regclass and attname = 'score')),
  (2, '点の決まり(適用の後だけある)', coalesce((select pg_get_constraintdef(oid) from pg_constraint where conrelid = 'public.rankings'::regclass and conname = 'rankings_score_range'), '無し')),
  (3, '記録の数・いちばん高い点', (select count(*) || '件・' || max(score) from public.rankings)),
  (4, '922京を超えた記録(送り直しが届くと増える)', (select count(*)::text from public.rankings where score > 9223372036854775807)),
  (5, '使えない索引(0本)・索引の数(8本)', (select count(*) filter (where not indisvalid) || '本・' || count(*) || '本' from pg_index where indrelid = 'public.rankings'::regclass)),
  (6, 'ビューの数(9)・security_invoker(9)', (select count(*) || '・' || count(*) filter (where 'security_invoker=on' = any(reloptions)) from v)),
  (7, 'ビューの点の列の型(bigint だけ)', (select string_agg(distinct format_type(a.atttypid, a.atttypmod), '・') from pg_attribute a join v on v.oid = a.attrelid where a.attname = 'score')),
  (8, '総合の点の列の型(numeric だけ)', (select string_agg(distinct format_type(a.atttypid, a.atttypmod), '・') from pg_attribute a join v on v.oid = a.attrelid where a.attname = 'total_score')),
  (9, 'モンヒロビートの記録・総合の人数(前と同じ)', (select count(*)::text from public.rhythm_scores) || '件・' || (select count(*)::text from public.rhythm_total_rankings) || '人'),
  (10, 'ゲームからの読み書き(t・t)', has_table_privilege('anon', 'public.rankings', 'select') || '・' || has_table_privilege('anon', 'public.rankings', 'insert'))
) t(番号, 確かめる事, 結果) order by 番号;
