# SINGULARITY のために流す SQL(案)

足すだけ。行は消さない・書き換えない。**画面より先に流す**(先に画面を出すと、遊んだ記録が1行も残らない)。流すのは窓口。

## ① 先に確かめる(読むだけ)

`rankings` に、音ゲーの点の上限を弾く決まりは**リポジトリの控えには見当たらない**。本番だけにある決まりが無いかを、1回だけ見てほしい。

```sql
select conname, pg_get_constraintdef(oid) from pg_constraint where conrelid = 'public.rankings'::regclass;
select policyname, cmd, qual, with_check from pg_policies where schemaname = 'public' and tablename = 'rankings';
select tgname, pg_get_triggerdef(oid) from pg_trigger where tgrelid = 'public.rankings'::regclass and not tgisinternal;
select max(score) from public.rankings where difficulty like 'Rhythm-%';
```

- 何も出なければ、点の上限の直しは要らない(105万を超える点がそのまま入る)
- `score` を縛る行があれば、その行の上限を 1,200,000 へ広げる SQL を足す(いちばん長い曲の全コンボで 1,085,430 点)

## ② 遊んだ記録の2つの表で、難易度の名前を受け付ける(足すだけ)

HELL を足した時(`docs/sql/rankings/RHYTHM_HELL_DIFFICULTY_APPLY.sql`)と同じ形。

```sql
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
```

## 要らない物

- 曲ごと・全曲合算・週間・イベントの順位: 難易度の名前で絞っていないので、送るだけで数えられる(`rhythm_scores` は `Rhythm-<曲>-<難易度>` の3つ区切りなら受け取る)
- マスモンランキング: 相棒の点は視点の動きに影響されないので、HELL の記録として数える。列は足さない
