-- 直近1時間に、置き場 game-assets から本当に読まれた回数と量(ゲームを通さない直接の読み出しも入る)。読むだけ
-- ★execute_sql ではなく query_logs(Supabase の記録・ClickHouse)で流す。時間の範囲は道具の iso_timestamp_start / iso_timestamp_end で直近1時間を渡す
-- hit=1 … 控え(CDN)から返した分 / hit=0 … それ以外。no_size … 記録に大きさが無かった回数(多いときは gb が小さく出ている)
-- 目安: 2行の gb の合計が 3 以上なら様子を見る(「全部」のダウンロード約6台分)。ips が少ないのに 10 以上なら、置き場を閉じる
select
  log_attributes['response.headers.cf_cache_status'] in ('HIT', 'STALE', 'REVALIDATED', 'UPDATING') as hit,
  count() as reads,
  round(sum(toInt64OrZero(log_attributes['response.headers.content_length'])) / 1e9, 3) as gb,
  countIf(toInt64OrZero(log_attributes['response.headers.content_length']) = 0) as no_size,
  uniq(log_attributes['request.headers.cf_connecting_ip']) as ips
from logs
where source = 'edge_logs'
  and log_attributes['request.method'] = 'GET'
  and startsWith(log_attributes['request.path'], '/storage/v1/object/public/game-assets/')
  and toInt32OrZero(log_attributes['response.status_code']) in (200, 206)
group by hit
order by hit desc
limit 10
