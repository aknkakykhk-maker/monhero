-- A. 同じ iPhone の中で、SINGULARITY とほかの難易度(EXPERT・MASTER・HELL)を比べる(読むだけ)
with f as (
  select device_key, difficulty = 'SINGULARITY' as sg,
         (stats->'frame'->>'n')::numeric as n,
         (stats->'frame'->>'avg')::numeric as ms,
         (stats->'frame'->>'over34')::numeric as o34,
         (stats->'frame'->'late'->>'n')::numeric as ln,
         (stats->'frame'->'late'->>'avg')::numeric as lms
    from public.rhythm_touch_diagnostics
   where platform = 'ios'
     and app_build >= '2026-12-23 23:26'
     and created_at >= '2026-12-23 23:26:00+09'
     and difficulty in ('EXPERT', 'MASTER', 'HELL', 'SINGULARITY')
     and jsonb_typeof(stats->'frame') = 'object'
     and (stats->'frame'->>'n')::numeric >= 1800
), d as (
  select device_key, sg, count(*) as c, sum(ms * n) / sum(n) as ms, 100 * sum(o34) / sum(n) as o34,
         sum(lms * ln) / nullif(sum(ln) filter (where lms is not null), 0) as lms
    from f group by device_key, sg
), p as (
  select a.c as sc, b.c as bc, a.ms as sms, b.ms as bms, a.o34 as so, b.o34 as bo, a.lms as sl, b.lms as bl,
         (a.ms >= 17.3 and b.ms < 17.3) or a.o34 - b.o34 >= 1.0
           or coalesce(a.lms >= 17.3 and coalesce(b.lms, b.ms) < 17.3, false) as heavy,
         a.ms <= 16.9 and a.o34 - b.o34 <= 0.5 and coalesce(a.lms, a.ms) <= 16.9 as good
    from d a join d b using (device_key) where a.sg and not b.sg
)
select '全体(真ん中の値)' as 行, count(*) as 台数, count(*) filter (where heavy) as 重い台, count(*) filter (where good) as よい台,
       coalesce(sum(sc), 0) as sg回, coalesce(sum(bc), 0) as 他回,
       round(percentile_cont(0.5) within group (order by sms)::numeric, 2) as sg_ms,
       round(percentile_cont(0.5) within group (order by bms)::numeric, 2) as 他_ms,
       round(percentile_cont(0.5) within group (order by so)::numeric, 2) as sg_とび率,
       round(percentile_cont(0.5) within group (order by bo)::numeric, 2) as 他_とび率,
       round(percentile_cont(0.5) within group (order by sl)::numeric, 2) as sg_2分後,
       round(percentile_cont(0.5) within group (order by bl)::numeric, 2) as 他_2分後
  from p
union all
(select case when heavy then '重い' when good then 'よい' else '間' end, 1, heavy::int, good::int, sc, bc,
        round(sms, 2), round(bms, 2), round(so, 2), round(bo, 2), round(sl, 2), round(bl, 2)
   from p order by heavy desc, so - bo desc limit 30);
