-- B. 同じ iPhone の中で、大型アップデートの前(3日間)と後を比べる(SINGULARITY は除く・読むだけ)
with f as (
  select device_key, app_build >= '2026-12-23 23:26' as aft,
         (stats->'frame'->>'n')::numeric as n,
         (stats->'frame'->>'avg')::numeric as ms,
         (stats->'frame'->>'over34')::numeric as o34,
         (stats->'frame'->'late'->>'n')::numeric as ln,
         (stats->'frame'->'late'->>'avg')::numeric as lms
    from public.rhythm_touch_diagnostics
   where platform = 'ios'
     and created_at >= '2026-12-20 23:26:00+09'
     and difficulty in ('EXPERT', 'MASTER', 'HELL')
     and jsonb_typeof(stats->'frame') = 'object'
     and (stats->'frame'->>'n')::numeric >= 1800
), d as (
  select device_key, aft, count(*) as c, sum(ms * n) / sum(n) as ms, 100 * sum(o34) / sum(n) as o34,
         sum(lms * ln) / nullif(sum(ln) filter (where lms is not null), 0) as lms
    from f group by device_key, aft
), p as (
  select a.c as ac, b.c as bc, a.ms as ams, b.ms as bms, a.o34 as ao, b.o34 as bo, a.lms as al, b.lms as bl,
         (a.ms >= 17.3 and b.ms < 17.3) or a.o34 - b.o34 >= 1.0
           or coalesce(a.lms >= 17.3 and coalesce(b.lms, b.ms) < 17.3, false) as worse,
         (b.ms >= 17.3 and a.ms < 17.3) or b.o34 - a.o34 >= 1.0
           or coalesce(b.lms >= 17.3 and coalesce(a.lms, a.ms) < 17.3, false) as better
    from d a join d b using (device_key) where a.aft and not b.aft
)
select count(*) as 台数, count(*) filter (where worse) as 重くなった台, count(*) filter (where better) as 軽くなった台,
       coalesce(sum(bc), 0) as 前の回, coalesce(sum(ac), 0) as 後の回,
       round(percentile_cont(0.5) within group (order by bms)::numeric, 2) as 前_ms,
       round(percentile_cont(0.5) within group (order by ams)::numeric, 2) as 後_ms,
       round(percentile_cont(0.5) within group (order by bo)::numeric, 2) as 前_とび率,
       round(percentile_cont(0.5) within group (order by ao)::numeric, 2) as 後_とび率,
       round(percentile_cont(0.5) within group (order by bl)::numeric, 2) as 前_2分後,
       round(percentile_cont(0.5) within group (order by al)::numeric, 2) as 後_2分後
  from p;
