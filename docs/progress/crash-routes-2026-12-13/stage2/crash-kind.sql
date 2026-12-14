-- 落ちた記録の「途切れ方」を数える(2026-12-14 r1210-002 追記14・読むだけ)
-- 2026-12-14 夕 第2版: wk だけで分けず、wk と wb を照らし合わせる。合わない行・心拍の無い行は「不明」。
--   裏・タブ破棄の印は別枠。除く前の全件数と、分類に使えた件数の両方を出す。
--   ★「突然消えた」は途切れ方の分類で、原因(重さ・メモリ不足)は言えない。下の「分かったこと」の②のとおり、裏で消された物も混ざりうる
--
-- 足あと(trail)の最後: ;end f i g lt v n;wk<秒> wb<秒>(または wk?)
--   w = Worker が IndexedDB に最後に書いた時刻、m = その時 Worker が持っていた主の処理の最後の心拍、
--   crashAt = localStorage に残った最後の beat(前回の記録の時刻)
--   wk = (w − m) 秒、wb = (w − crashAt) 秒。 d = wb − wk = (m − crashAt) 秒
--
-- 分かったこと(2026-12-14 窓口がブラウザで今のコードを動かして確かめた。Chromium・1つのプロフィール・プロセスごと強制終了)
--   ① localStorage は書いてもすぐ保存されず、プロセスごと消えると最後の十数秒が失われる。IndexedDB(Worker の値)は残る。
--      そのため正常でも crashAt が古くなり、wb は wk より大きく出る(1タブの正常な記録で d = 20 秒前後。4回とも同じ)
--        突然消えた(前に出たまま強制終了) … wk0 wb20(4回)
--        固まり(主の処理を20秒止めてから強制終了) … wk18 wb38(d=20)
--      → チャッピーの模擬の「wk1 wb26」は、正常な突然消えたと同じ形。これだけでは別タブの混ざりとは言えない
--   ② (12/14 夕に直した・#9997 の次の PR)裏へ回して30秒たってから強制終了しても、裏へ回った印(open=false)が localStorage ごと失われ、「wk0 wb20」と前に出たまま消えた形で残った。
--      今の記録では、裏で消された物と前で消えた物を見分けられない(v の印も古い心拍の物)
--      → 裏へ回った瞬間に Worker が IndexedDB へ「裏へ回った」(h:1)を書くようにし、次の起動で wk の後ろに「bg」が付く。
--        直したあとの同じ試し: 裏で消された … wk1 wb21 bg / 前で消えた … wk0 wb20(bg なし)。
--        直す前の版の記録(bg が付かない)には、裏で消された物が「突然消えた」に混ざりうる。数えるのは直した版(build)以降で
--   ③ 2つのタブで開いて強制終了 … wk1 wb41(d=40)。正常より d が大きくなるが、①の遅れの幅しだいで重なる
--   ④ d が負(m が crashAt より前)になるのは、主の処理が止まっているのに beat だけ進んだ形で、1タブの正常な動きでは起きない
--      (チャッピーの模擬「wk20 wb-4」は d = −24)。別タブ・古い Worker の値が混ざったとみて「不明」
--   許すずれ: d が −3〜+30 秒(① の20秒に余裕を足す。秒の丸めと Worker の3秒間隔で −3 まで)。外れたら「不明(ずれ)」
--
-- 0) 全件と内訳(除く前の全件数・別枠・分類に使えた件数)
with r as (
  select id, crashed_at, screen, device, trail,
    (trail like 'discarded;%') as discarded,
    substring(trail from ';end [^;]* v([a-z?])') as vis,
    substring(trail from ';wk([0-9]+) wb-?[0-9]+')::int as wk,
    substring(trail from ';wk[0-9]+ wb(-?[0-9]+)')::int as wb
  from crash_reports
  where trail like '%;end %'
), k as (
  select *, (wb - wk) as d,
    case
      when discarded then '別枠: タブ破棄の印'
      when vis = 'h' then '別枠: 裏に回っていた'
      when trail ~ ';wk[0-9]+ wb-?[0-9]+ bg' then '別枠: 裏へ回ったあと消えた(bg)'
      when wk is null then '不明: 心拍なし(wk?)'
      when (wb - wk) < -3 or (wb - wk) > 30 then '不明: wk と wb がずれる'
      when wk >= 8 then '固まり'
      else '突然消えた(裏で消された物を含みうる)'
    end as kind
  from r
)
select kind, count(*) as n,
  (select count(*) from crash_reports) as all_reports,
  (select count(*) from k) as with_end
from k group by kind order by kind;

-- 1) 1件ずつ(端末は名前を出さず、同じ端末かどうかだけ番号で)
with r as (
  select id, crashed_at, screen, build, device, trail,
    (trail like 'discarded;%') as discarded,
    substring(trail from ';end [^;]* v([a-z?])') as vis,
    substring(trail from ';end ([^;]*)') as end_info,
    substring(trail from ';wk([0-9]+) wb-?[0-9]+')::int as wk,
    substring(trail from ';wk[0-9]+ wb(-?[0-9]+)')::int as wb
  from crash_reports
  where trail like '%;end %'
)
select id, to_char(crashed_at at time zone 'Asia/Tokyo', 'MM/DD HH24:MI') as jst, screen, build,
  dense_rank() over (order by device) as device_no, end_info, wk, wb, (wb - wk) as d,
  case
    when discarded then '別枠: タブ破棄の印'
    when vis = 'h' then '別枠: 裏に回っていた'
    when trail ~ ';wk[0-9]+ wb-?[0-9]+ bg' then '別枠: 裏へ回ったあと消えた(bg)'
    when wk is null then '不明: 心拍なし(wk?)'
    when (wb - wk) < -3 or (wb - wk) > 30 then '不明: wk と wb がずれる'
    when wk >= 8 then '固まり'
    else '突然消えた(裏で消された物を含みうる)'
  end as kind
from r
order by crashed_at desc;

-- 2) 途切れ方ごとの件数(画面ごと)
with r as (
  select screen, trail,
    (trail like 'discarded;%') as discarded,
    substring(trail from ';end [^;]* v([a-z?])') as vis,
    substring(trail from ';wk([0-9]+) wb-?[0-9]+')::int as wk,
    substring(trail from ';wk[0-9]+ wb(-?[0-9]+)')::int as wb
  from crash_reports
  where trail like '%;end %'
)
select
  case
    when discarded then '別枠: タブ破棄の印'
    when vis = 'h' then '別枠: 裏に回っていた'
    when trail ~ ';wk[0-9]+ wb-?[0-9]+ bg' then '別枠: 裏へ回ったあと消えた(bg)'
    when wk is null then '不明: 心拍なし(wk?)'
    when (wb - wk) < -3 or (wb - wk) > 30 then '不明: wk と wb がずれる'
    when wk >= 8 then '固まり'
    else '突然消えた(裏で消された物を含みうる)'
  end as kind,
  screen, count(*) as n
from r
group by 1, 2
order by 1, 3 desc;
