-- モンヒロビート: 12/22 の軽量化(第1〜3弾)の前と後を、実機の記録で比べる。読むだけ(どの表も変えない)。
-- 公開から3〜7日たってから流す。日数は days の数字を変える。
--
-- 版の見分け方(stats.frame に足した欄が、あるか無いかで分ける。app_build の数字を覚えなくてよい)
--   aa が無い・ecl も無い … 前(12/22 より前の版)
--   ecl はある・aa が無い … 第1弾+第2弾の1(塗る量を減らす・初めての描き方を曲の前に)だけ入った版
--   aa = 0              … 後(ふちを自前でならす版。第2弾の2も入っている)
--   aa = 1              … 後の版で、デバッグ設定から「前のならし方」に戻して遊んだ回・空中の見た目「3D」の回
--
-- 見る所
--   over34率 … 33ミリ秒を超えて間が空いたコマの割合(%)。「引っかかり」。小さいほど良い
--   late_avg … 曲の2分を過ぎてからのコマの間隔。熱で遅くなると大きくなる
--   tick     … ゲームの1コマの計算(ミリ秒)
--   startmax … 曲の最初の5秒で、いちばん長く止まった時間

-- ① 版ごと(iPhone・Android 別、月蝕で遊んだ回だけも分かるように)
with params as (select 14 as days),
f as (
  select created_at, app_build, device_key, platform, song_id, difficulty, stats->'frame' as fr
  from public.rhythm_touch_diagnostics, params
  where created_at >= now() - make_interval(days => params.days)
    and jsonb_typeof(stats->'frame') = 'object'
    and coalesce((stats->'frame'->>'n')::numeric, 0) >= 1500
    and stats->'frame'->>'draw' in ('gpu', 'webgl')
), v as (
  select *,
    case when fr ? 'aa' then case when fr->>'aa' = '0' then '3_後(ふち=自前)' else '4_後(前のならし方)' end
         when fr ? 'ecl' then '2_第1弾と第2弾の1' else '1_前' end as ver
  from f
)
select ver, platform,
  count(*) as 曲数, count(distinct device_key) as 端末数, min(app_build) as 最初の版, max(app_build) as 最後の版,
  round(avg((fr->>'avg')::numeric), 2) as 平均ms,
  round(avg((fr->>'p95')::numeric), 1) as p95,
  round(100 * sum((fr->>'over34')::numeric) / nullif(sum((fr->>'n')::numeric), 0), 3) as over34率,
  round(100 * sum((fr->>'over50')::numeric) / nullif(sum((fr->>'n')::numeric), 0), 3) as over50率,
  round(avg((fr->>'tickAvg')::numeric), 2) as tick,
  round(avg((fr->>'startMax')::numeric), 0) as startmax,
  round(avg(nullif(fr->'late'->>'avg', '')::numeric), 2) as late_avg
from v
group by ver, platform
order by platform, ver;

-- ② 同じ端末・同じ曲・同じ難易度で、前と後の両方がある組だけ(いちばん公平な比べ)
with f as (
  select device_key, platform, song_id, difficulty, stats->'frame' as fr
  from public.rhythm_touch_diagnostics
  where created_at >= now() - interval '21 days'
    and jsonb_typeof(stats->'frame') = 'object'
    and coalesce((stats->'frame'->>'n')::numeric, 0) >= 1500
    and stats->'frame'->>'draw' in ('gpu', 'webgl')
), p as (
  select platform, device_key, song_id, difficulty,
    count(*) filter (where not fr ? 'ecl') as n0, count(*) filter (where fr->>'aa' = '0') as n1,
    sum((fr->>'over34')::numeric) filter (where not fr ? 'ecl') as o0, sum((fr->>'n')::numeric) filter (where not fr ? 'ecl') as c0,
    sum((fr->>'over34')::numeric) filter (where fr->>'aa' = '0') as o1, sum((fr->>'n')::numeric) filter (where fr->>'aa' = '0') as c1,
    avg((fr->>'avg')::numeric) filter (where not fr ? 'ecl') as a0, avg((fr->>'avg')::numeric) filter (where fr->>'aa' = '0') as a1,
    avg((fr->>'tickAvg')::numeric) filter (where not fr ? 'ecl') as t0, avg((fr->>'tickAvg')::numeric) filter (where fr->>'aa' = '0') as t1
  from f group by 1, 2, 3, 4
)
select platform, count(*) as 組, count(distinct device_key) as 端末数,
  round(100 * sum(o0) / nullif(sum(c0), 0), 3) as over34率_前, round(100 * sum(o1) / nullif(sum(c1), 0), 3) as over34率_後,
  round(avg(a0), 2) as 平均ms_前, round(avg(a1), 2) as 平均ms_後, round(avg(t0), 2) as tick_前, round(avg(t1), 2) as tick_後
from p where n0 > 0 and n1 > 0
group by platform;

-- ③ 後の版で、まだ 100ms を超えて止まった所(曲・何秒目・そのとき何をしていたか)
select created_at, app_build, platform, song_id, difficulty, stats->'frame'->'long' as 止まった所, stats->'frame'->>'why' as 遅いコマのしていた事, stats->'frame'->>'plates' as 板の絵
from public.rhythm_touch_diagnostics
where created_at >= now() - interval '14 days'
  and stats->'frame'->>'aa' = '0'
  and coalesce((stats->'frame'->>'max')::numeric, 0) >= 100
order by created_at desc
limit 60;
