-- モンヒロビートの7段目の難易度 SINGULARITY を、プレイ記録とタッチ診断の表で受け付ける(2026-12-22 作成・まだ流していない)。
-- ★公開の印(RELEASE_FLAGS.rhythmSingularity)を入れる前に流す。先に画面を出すと、遊んだ記録が1行も残らない。流すのは窓口。
-- HELL を足した時(RHYTHM_HELL_DIFFICULTY_APPLY.sql)と同じ形で、受け付ける名前を1つ足すだけ。行は消さない・書き換えない。
-- 全国ランキング(rankings)は触らない。difficulty 列は 'Rhythm-<曲>-<難易度>' の文字列で、点の上限の決まりも無い(2026-12-22 に窓口が本番で確かめた)。
begin;
alter table public.rhythm_play_logs drop constraint if exists rhythm_play_logs_difficulty_check;
alter table public.rhythm_play_logs add constraint rhythm_play_logs_difficulty_check
  check (difficulty in ('EASY','NORMAL','HARD','EXPERT','MASTER','HELL','SINGULARITY'));
alter table public.rhythm_touch_diagnostics drop constraint if exists rhythm_touch_diag_difficulty_check;
alter table public.rhythm_touch_diagnostics add constraint rhythm_touch_diag_difficulty_check
  check (difficulty in ('EASY','NORMAL','HARD','EXPERT','MASTER','HELL','SINGULARITY'));
commit;
select conname, pg_get_constraintdef(oid) from pg_constraint
 where conname in ('rhythm_play_logs_difficulty_check','rhythm_touch_diag_difficulty_check');
