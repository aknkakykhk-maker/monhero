-- 落ちた記録の「途切れ方」を数える(2026-12-14 r1210-002 追記14・読むだけ)
-- 足あと(trail)の最後: ;end f<最後のコマから秒> i<最後の操作から秒> g<タイマーの遅れの最大ms> lt<長い仕事の最大ms>/<回数> v<v=見えていた h=裏> n<回線>;wk<固まっていた秒> wb<秒>
--   wk = 裏の作業(Worker)の最後の時刻 − 主の処理の最後の心拍。突然消えた(プロセスごと)なら 0〜5、主の処理が固まったまま終わったなら その秒数。wk? は Worker の値が無い(古い版・Worker が使えない)
--   見分けの境目は 8 秒(Worker は3秒・心拍は2秒ごとに書くので、突然消えても最大5秒ほどの差が出る)
-- 1) 1件ずつ
select id,
  to_char(crashed_at at time zone 'Asia/Tokyo', 'MM/DD HH24:MI') as jst,
  screen, device, build,
  substring(trail from ';end ([^;]*)') as end_info,
  substring(trail from ';wk([0-9]+)')::int as frozen_sec,
  case
    when trail !~ ';wk[0-9]' then '不明'
    when substring(trail from ';wk([0-9]+)')::int >= 8 then '固まり'
    else '突然消えた'
  end as kind
from crash_reports
where trail like '%;end %'
order by crashed_at desc;

-- 2) 途切れ方ごとの件数(画面ごと)
select
  case
    when trail !~ ';wk[0-9]' then '不明'
    when substring(trail from ';wk([0-9]+)')::int >= 8 then '固まり'
    else '突然消えた'
  end as kind,
  screen, count(*) as n
from crash_reports
where trail like '%;end %'
group by 1, 2
order by 1, 3 desc;
