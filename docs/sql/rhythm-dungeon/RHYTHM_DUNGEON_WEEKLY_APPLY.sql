-- モンヒロビート「無限回廊」(ビートダンジョン)の週間ランキング用の表を足すSQL(2026-12-10・r1209-017・社長「無限回廊は週間ランキング」)。
--   public.rhythm_dungeon_weekly … 1人1週1行(breeder_id・week)。並べ方は 深さ → 合計の点数 → はやく着いた順(updated_at)。
-- 読み取り専用: いいえ。
-- 本番変更が残るか: はい。安全確認に成功した場合だけ最後に commit する。1回で流せる形にまとめてある。
--
-- ★足すだけ。既存の表(rankings・rhythm_beat_ranks・rhythm_buddy_ranks など)には一切触らない
--   (DROP・DELETE・ALTER・UPDATE・RLS/権限の変更をしない)。最後に「件数が変わっていない」ことを機械的に確かめる。
-- 書き込みの守り: ビートランク(docs/sql/rhythm-beat-rank/RHYTHM_BEAT_RANK_APPLY.sql)と同じ「持ち主の鍵」の形。
--   端末が長い鍵を作って持ち(mh_rhythm_dungeon_best_v1 の k)、表には md5 の指紋だけを置く。表へ直接は書かせず、鍵を確かめる関数
--   rhythm_dungeon_weekly_put だけが書く。同じ週は良い方(深さ → 合計点)だけを残す。
-- 週: 月曜4時(日本時間)で切り替わる。アプリの rhythmDungeonWeekKey と同じ数え方で、受け付けるのは今週と先週(切り替わりの直前に送った分)だけ。
begin;

create temporary table dungeon_weekly_counts_before on commit drop as
select (select count(*) from public.rankings) as rankings_count,
       (select count(*) from public.rhythm_beat_ranks) as beat_count,
       (select count(*) from public.rhythm_buddy_ranks) as buddy_count;

-- 既に別物の rhythm_dungeon_weekly がある環境では、上書きせず止める
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'rhythm_dungeon_weekly')
     and not exists (select 1 from information_schema.columns
                     where table_schema = 'public' and table_name = 'rhythm_dungeon_weekly' and column_name = 'depth') then
    raise exception 'public.rhythm_dungeon_weekly が別の形で既に存在します。内容を確認してから再実行してください';
  end if;
end $$;

create table if not exists public.rhythm_dungeon_weekly (
  breeder_id    text        not null,
  week          date        not null,
  key_hash      text        not null,
  user_name     text        not null,
  icon          text,
  profile_frame text,
  depth         integer     not null default 0,
  score         bigint      not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint rhythm_dungeon_weekly_pkey primary key (breeder_id, week),
  constraint rhythm_dungeon_weekly_breeder_id_format check (breeder_id ~ '^[A-Za-z0-9_-]{8,64}$'),
  constraint rhythm_dungeon_weekly_user_name_len check (char_length(user_name) between 1 and 40),
  constraint rhythm_dungeon_weekly_range check (depth between 0 and 100000 and score between 0 and 1000000000000)
);
comment on table public.rhythm_dungeon_weekly is
  'モンヒロビート「無限回廊」の週間ランキング(2026-12-10から)。1人1週1行。書くのは rhythm_dungeon_weekly_put だけ(持ち主の鍵の指紋を確かめる)';

create index if not exists rhythm_dungeon_weekly_order_idx on public.rhythm_dungeon_weekly (week, depth desc, score desc, updated_at asc);

-- 今週の頭(月曜4時・日本時間で数えた日付)
create or replace function public.rhythm_dungeon_week_now()
returns date language sql stable as $$
  select (date_trunc('week', (now() at time zone 'Asia/Tokyo') - interval '4 hours'))::date
$$;

create or replace function public.rhythm_dungeon_weekly_put(
  p_id text, p_key text, p_week date, p_name text, p_icon text, p_frame text, p_depth integer, p_score bigint)
returns text language plpgsql security definer set search_path = public as $$
declare cur public.rhythm_dungeon_weekly; wk date := public.rhythm_dungeon_week_now();
begin
  if p_id is null or p_id !~ '^[A-Za-z0-9_-]{8,64}$' or p_key is null or length(p_key) not between 24 and 128
     or p_week is null or p_week not in (wk, wk - 7)
     or p_depth is null or p_depth < 0 or p_depth > 100000 or p_score is null or p_score < 0 or p_score > 1000000000000
     or char_length(coalesce(p_name, '')) not between 1 and 40 then
    return 'bad';
  end if;
  -- 鍵はその人の最初の行の指紋に合わせる(週が変わっても同じ鍵)
  if exists (select 1 from public.rhythm_dungeon_weekly where breeder_id = p_id and key_hash <> md5(p_key)) then
    return 'locked';
  end if;
  select * into cur from public.rhythm_dungeon_weekly where breeder_id = p_id and week = p_week for update;
  if found then
    if (p_depth, p_score) > (cur.depth, cur.score) then
      update public.rhythm_dungeon_weekly
         set user_name = p_name, icon = left(p_icon, 64), profile_frame = left(p_frame, 40),
             depth = p_depth, score = p_score, updated_at = now()
       where breeder_id = p_id and week = p_week;
    else
      update public.rhythm_dungeon_weekly
         set user_name = p_name, icon = left(p_icon, 64), profile_frame = left(p_frame, 40)
       where breeder_id = p_id and week = p_week;
    end if;
  else
    insert into public.rhythm_dungeon_weekly (breeder_id, week, key_hash, user_name, icon, profile_frame, depth, score)
    values (p_id, p_week, md5(p_key), p_name, left(p_icon, 64), left(p_frame, 40), p_depth, p_score);
  end if;
  return 'ok';
end $$;

-- その週の自分の順位(自分より上にいる人の数 + 1)。行が無ければ null
create or replace function public.rhythm_dungeon_weekly_place(p_id text, p_week date)
returns integer language sql stable security definer set search_path = public as $$
  select 1 + (select count(*) from public.rhythm_dungeon_weekly o
              where o.week = m.week
                and (o.depth, o.score, -extract(epoch from o.updated_at)) > (m.depth, m.score, -extract(epoch from m.updated_at)))::integer
  from public.rhythm_dungeon_weekly m where m.breeder_id = p_id and m.week = p_week
$$;

alter table public.rhythm_dungeon_weekly enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies
                 where schemaname = 'public' and tablename = 'rhythm_dungeon_weekly' and policyname = 'rhythm_dungeon_weekly_select') then
    create policy rhythm_dungeon_weekly_select on public.rhythm_dungeon_weekly for select to anon, authenticated using (true);
  end if;
end $$;
-- 表へは直接書かせない(insert・update・delete の権限を与えない)。読むのは見せてよい列だけ(key_hash は見せない)
revoke all on public.rhythm_dungeon_weekly from anon, authenticated;
grant select (breeder_id, week, user_name, icon, profile_frame, depth, score, updated_at) on public.rhythm_dungeon_weekly to anon, authenticated;
revoke all on function public.rhythm_dungeon_weekly_put(text, text, date, text, text, text, integer, bigint) from public;
grant execute on function public.rhythm_dungeon_weekly_put(text, text, date, text, text, text, integer, bigint) to anon, authenticated;
grant execute on function public.rhythm_dungeon_weekly_place(text, date) to anon, authenticated;
grant execute on function public.rhythm_dungeon_week_now() to anon, authenticated;

-- 安全確認: 既存の表の件数が変わっていなければ commit。変わっていたら止めて、何も残さない
do $$
declare b record;
begin
  select * into b from dungeon_weekly_counts_before;
  if b.rankings_count <> (select count(*) from public.rankings)
     or b.beat_count <> (select count(*) from public.rhythm_beat_ranks)
     or b.buddy_count <> (select count(*) from public.rhythm_buddy_ranks) then
    raise exception '既存の表の件数が変わりました。止めます(何も残しません)';
  end if;
end $$;

select 'rhythm_dungeon_weekly を足しました' as 結果,
       (select count(*) from public.rhythm_dungeon_weekly) as 行の数,
       public.rhythm_dungeon_week_now() as 今週の頭;

commit;
