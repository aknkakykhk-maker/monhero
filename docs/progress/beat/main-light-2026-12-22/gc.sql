-- モンヒロビート: 曲の後半の 100ms 超の止まりが、第5弾(演奏中に canvas を捨てない・3-6)で無くなったかを見る。読むだけ(どの表も変えない)。
-- 公開から3日たってから流す。
--   gc  … 「大きなごみ集めの数/そのうち止まった数(40ms超)/いちばん長い止まり(ms)」。この欄がある行 = 第5弾より後の版
--   ms  … ずれを ms の数字で出す設定か(1/0) / hud … 判定の字とコンボを板で描いたか(1/0)

-- ① 前と後: 90秒以上の曲のうち、40秒より後に 100ms を超えて止まった曲の割合(端末の種類ごと)
with f as (
  select platform, device_key, created_at, stats->'frame' as fr
  from public.rhythm_touch_diagnostics
  where created_at >= '2026-12-06T13:45:00Z'
    and jsonb_typeof(stats->'frame') = 'object'
    and coalesce((stats->'frame'->>'n')::numeric, 0) >= 5400
    and coalesce((stats->'frame'->>'over100')::numeric, 0) <= 4
), v as (
  select *, case when fr ? 'gc' then '後' else '前' end as ver,
    exists (select 1 from unnest(string_to_array(coalesce(fr->>'long', ''), ';')) x where x <> '' and split_part(x, ':', 1)::numeric >= 40) as late_stop
  from f
)
select platform, ver, count(*) as 曲数, count(distinct device_key) as 端末数,
  count(*) filter (where late_stop) as 後半に止まった曲, round(100.0 * count(*) filter (where late_stop) / count(*), 1) as 割合,
  min(created_at) as 最初, max(created_at) as 最後
from v group by platform, ver order by platform, ver desc;

-- ② 後の版で、ずれの出し方ごと。止まりがごみ集めだったかも見る(ごみ集めで止まった数の合計 と 100ms超の数の合計 を比べる)
select platform, (stats->'frame'->>'ms') as ms表示, (stats->'frame'->>'hud') as 字を板で, count(*) as 曲数,
  round(avg(split_part(stats->'frame'->>'gc', '/', 1)::numeric), 1) as 大きなごみ集め_1曲,
  sum(split_part(stats->'frame'->>'gc', '/', 2)::numeric) as ごみ集めで止まった数, max(split_part(stats->'frame'->>'gc', '/', 3)::numeric) as 最長ms,
  sum((stats->'frame'->>'over100')::numeric) as 超えた数_100ms
from public.rhythm_touch_diagnostics
where jsonb_typeof(stats->'frame') = 'object' and stats->'frame'->>'gc' is not null
group by 1, 2, 3 order by 1, 2, 3;
