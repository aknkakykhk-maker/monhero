-- モンヒロビート: 曲の後半の 100ms 超の止まりが、この直し(演奏中に canvas を捨てない)で無くなったかを見る。読むだけ(どの表も変えない)。
-- 公開から3日たってから流す。
--   gc  … 「大きなごみ集めの数/そのうち止まった数(40ms超)/いちばん長い止まり(ms)」。この欄がある行 = この直しより後の版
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

-- ③ 端末ごと(2026-12-23 追加)。社長の端末は「ずれの表示」を出していないので、①②の合計ではなく、その端末の行だけで見る。
--   端末の番号(1,2,…)は、新しく遊んだ順の仮の番号。device_key そのものは出さない・報告にも書かない。
--   社長の端末は「最後に遊んだ時刻・曲」で見分ける。
--   止まり40秒前 / 止まり40秒後 … 100ms を超えて止まった回数(1曲で記録するのは先頭の数回まで)
with f as (
  select device_key, platform, song_id, difficulty, created_at, stats->'frame' as fr
  from public.rhythm_touch_diagnostics
  where created_at >= now() - interval '14 days'
    and jsonb_typeof(stats->'frame') = 'object'
    and coalesce((stats->'frame'->>'n')::numeric, 0) >= 5400
), s as (
  select f.*,
    (select count(*) from unnest(string_to_array(coalesce(fr->>'long', ''), ';')) x where x <> '' and split_part(x, ':', 1)::numeric < 40) as early_n,
    (select count(*) from unnest(string_to_array(coalesce(fr->>'long', ''), ';')) x where x <> '' and split_part(x, ':', 1)::numeric >= 40) as late_n,
    (select max(split_part(x, ':', 2)::numeric) from unnest(string_to_array(coalesce(fr->>'long', ''), ';')) x where x <> '' and split_part(x, ':', 1)::numeric >= 40) as late_max
  from f
), d as (
  select device_key, row_number() over (order by max(created_at) desc) as no from f group by device_key
)
select d.no as 端末, s.platform, case when fr ? 'gc' then '後' else '前' end as ver, fr->>'ms' as ms表示,
  count(*) as 曲数, sum(early_n) as 止まり40秒前, sum(late_n) as 止まり40秒後, count(*) filter (where late_n > 0) as 後半に止まった曲, max(late_max) as 後半の最長ms,
  to_char(max(created_at) at time zone 'Asia/Tokyo', 'MM-DD HH24:MI') as 最後に遊んだ時刻,
  (array_agg(song_id || ' ' || difficulty order by created_at desc))[1] as 最後の曲
from s join d using (device_key)
group by 1, 2, 3, 4 order by 1, 3 desc, 4;

-- ④ ③で見分けた端末の、後半の止まりの中身。いちばん下の「= 1」を、③の端末の番号に変えて流す。
--   gc の2つめの数が1以上なら、ごみ集めと重なった止まりがある。★0でも「ごみ集めではない」とは言い切れない
--   (手元の測りで、48秒に2回あったごみ集めを0回と数えた曲があった)。why は、遅いコマのときに何をしていたか
with f as (
  select device_key, song_id, difficulty, created_at, app_build, stats->'frame' as fr
  from public.rhythm_touch_diagnostics
  where created_at >= now() - interval '14 days'
    and jsonb_typeof(stats->'frame') = 'object'
    and coalesce((stats->'frame'->>'n')::numeric, 0) >= 5400
), d as (
  select device_key, row_number() over (order by max(created_at) desc) as no from f group by device_key
)
select to_char(f.created_at at time zone 'Asia/Tokyo', 'MM-DD HH24:MI') as 時刻, f.app_build, f.song_id, f.difficulty,
  fr->>'long' as 止まった所, fr->>'gc' as gc, fr->>'ms' as ms表示, fr->>'effect' as 演出量, fr->>'light' as 軽量, fr->>'why' as 遅いコマのしていた事
from f join d using (device_key)
where exists (select 1 from unnest(string_to_array(coalesce(fr->>'long', ''), ';')) x where x <> '' and split_part(x, ':', 1)::numeric >= 40)
  and d.no = 1
order by f.created_at desc limit 40;
