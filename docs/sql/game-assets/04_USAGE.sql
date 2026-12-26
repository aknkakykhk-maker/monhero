-- 置き場から読んだ量を見る(読むだけ・execute_sql で流す)。毎週木曜の報告にこの5つの数を載せる。
-- 毎朝も1回流し、「★」の日だけ社長への報告の先頭に1行出す。「問題なし」の日は出さない(2026-12-26 窓口)
-- 「だめだった割合」が 5 を超えたら、置き場の側を調べる
-- ★この数は、ゲームが知らせた分だけ。「★」が出たら、止める(on_air を切る)前に、置き場の側の本当の通信量
--   (03_HOURLY_LOG.sql と、Supabase の Usage の画面)と見比べる。そちらが多くなければ止めない
with t as (select (now() at time zone 'Asia/Tokyo')::date as d),
 s as (select * from public.game_asset_state),
 n as (select
   coalesce(sum(r.bytes) filter (where r.day = t.d), 0) / 1e9 as today,
   coalesce(sum(r.bytes) filter (where r.day = t.d - 1), 0) / 1e9 as yesterday,
   coalesce(sum(r.bytes) filter (where r.day > t.d - 7), 0) / 1e9 as week,
   coalesce(sum(r.bytes), 0) / 1e9 as month,
   coalesce(sum(r.reads) filter (where r.result <> 'ok' and r.day > t.d - 7), 0) as failed,
   coalesce(sum(r.reads) filter (where r.day > t.d - 7), 0) as tried
  from t left join public.game_asset_reads r on r.day > t.d - 31 group by t.d)
select case when not s.on_air then '★止め札が出ている'
    when greatest(n.today, n.yesterday) >= s.day_limit_gb then '★1日の線を超えた'
    when n.month >= s.limit_gb then '★31日の線を超えた'
    when n.month >= s.limit_gb * 0.7 then '注意: 31日の線の7割'
    else '問題なし' end as 判定,
  round(n.week, 2) as 直近7日gb, round(n.month, 2) as 直近31日gb, s.limit_gb as 線gb,
  round(100.0 * n.failed / nullif(n.tried, 0), 1) as だめだった割合
from n, s;
