-- 第1段の直しのあとに落ちた記録(読むだけ・2026-12-13 テンポくん)
-- 12/12 0時(JST)から後に届いた分を、版(build = 配信物を作った時刻 JST)・場面・端末・足あとの最後の3つで出す。
-- 足あと(trail)の1つは「秒 画面/モード m<MB> n<部品> i<絵> c<canvas> <層> g<GPU> a<音>」。最後の層が落ちる直前の場面
with r as (
  select
    id,
    to_char(received_at at time zone 'Asia/Tokyo', 'MM-DD HH24:MI') as recv_jst,
    to_char(crashed_at  at time zone 'Asia/Tokyo', 'MM-DD HH24:MI') as crashed_jst,
    build, screen, mode, song, played_sec, mem_mb, heap_limit_mb, device_gb,
    case when device ilike '%iphone%' or device ilike '%ipad%' or device ilike '%ios%' then 'iPhone'
         when device ilike '%android%' then 'Android' else coalesce(device, '?') end as os,
    string_to_array(coalesce(trail, ''), ';') as steps
  from public.crash_reports
  where received_at >= timestamptz '2026-12-12 00:00+09'
)
select
  id, recv_jst, crashed_jst, build, os, device_gb, screen, mode, song, played_sec, mem_mb, heap_limit_mb,
  array_to_string(steps[greatest(1, array_length(steps, 1) - 2):array_length(steps, 1)], ' | ') as last3
from r
order by recv_jst;
