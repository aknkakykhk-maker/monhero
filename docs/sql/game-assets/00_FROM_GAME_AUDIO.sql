-- 2026-12-22 に流した古い名前の版(先端 41f553f5 の docs/sql/game-audio/01_APPLY.sql)を片づける。01_APPLY.sql の前に1回だけ
-- 消すのは、その SQL が作って、まだ1度も使っていない物だけ。1行でも中身があれば、何も変えずに止まる
begin;
do $$
declare v_reads bigint := 0;
begin
  if exists (select 1 from storage.objects where bucket_id = 'game-audio') then raise exception 'game-audio に物が入っています。止めました'; end if;
  if to_regclass('public.game_audio_reads') is not null then execute 'select count(*) from public.game_audio_reads' into v_reads; end if;
  if v_reads > 0 then raise exception 'game_audio_reads に記録があります。止めました'; end if;
end $$;
drop function if exists public.game_audio_report(text[], text[]);
drop function if exists public.audio_sync_call(text);
drop function if exists public.audio_sync_token_ok(text);
drop table if exists public.game_audio_reads;
drop table if exists public.game_audio_state;
delete from vault.secrets where name = 'audio_sync_token';
-- 空のバケットは SQL では消さずに閉じる(公式資料: 置き場の物を消すのは Storage の API から)
update storage.buckets set public = false where id = 'game-audio';
commit;
