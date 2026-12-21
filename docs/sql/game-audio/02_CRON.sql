-- 段階②から: 1時間に1回、足りない音源を写す(新曲もこれで入る)。足りない物が無ければ一覧を見るだけで終わる
select cron.schedule('audio-sync', '17 * * * *', $job$ select public.audio_sync_call('all'); $job$);
-- 止めるとき: select cron.unschedule('audio-sync');
