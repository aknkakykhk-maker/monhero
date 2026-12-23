-- モンヒロビートの全国ランキングに「全曲の一覧・最近の記録・人から見る」を足すSQL(2026-12-24・ビート部・台帳 r1223-194 / r1223-195)。
-- 読み取り専用: いいえ(新しい置き場所1つと、読むだけの関数5つを足す)。記録は1行も書かない・消さない・変えない。
-- 本番変更が残るか: はい。最後の確かめが通ったときだけ commit する。何度流しても同じ結果になる。
--
-- ★既存の表・列・ビュー・関数・RLS・権限には触らない(create だけ。同じ名前の既存の物は無い)。
--
-- 足すもの:
--   置き場所 rhythm_private … API から直接は呼べない所(公開しているのは public だけ)。中身の id はここから外へ出さない
--     rhythm_private.chart_places() … 譜面(曲×難易度)ごとの「1人1件のいちばん良い記録」と順位。難易度 'ALL' は曲ごと(全難易度)の順位
--   public.rhythm_rank_all_songs(me_id, me_name)            … 全曲の一覧(譜面ごとに 1位の人と点・人数・自分の順位)
--   public.rhythm_rank_all_recent(only_difficulty, max_rows) … 最近の記録(1人1譜面1件。その人のいちばん良い記録が出た時刻の新しい順)
--   public.rhythm_rank_all_people(me_id, me_name)           … 人の一覧(曲数・1位の数・最後の記録)
--   public.rhythm_rank_all_person(person, me_id, me_name)   … その人の譜面ごとの点と順位・自分の点と順位
--   どれも答えは JSON 1つ(1回の通信)。API の「1回1,000行まで」に掛からない。
--
-- 数え方(アプリの「この曲」の表 = data/rhythm-list.js の rhythmRankingDedupeByUser と同じ):
--   ・読む鍵: Rhythm-<曲>-<難易度> と、同じ譜面の …-2(2026-10-17 に届いた分)。作り直した譜面は新しい鍵(…-r2)だけ(rhythm_chart_resets)
--   ・並べ方: 点の高い順 → JUST MARVELOUS の多い順 → 先に出した順。順位に同着は無い(1,2,3…)
--   ・同じ人: ① 記録のID ② その表の中でその名前のIDが1つならそのID ③ プロフィール表で1人に定まる名前のID ④ 全部の記録でその名前のIDが1つならそのID ⑤ 名前
--   ・名前・アイコン・飾り枠: プロフィール表の「いまの物」。登録が無い人は、いちばん新しい記録の物
--   ・除外の曲(rhythm_ranking_song_exclusions)は総合と同じく出さない。出す曲・難易度の絞り込み(公開中か)はアプリがする
--
-- 外へ出すのは、いまの順位表で見える物だけ(名前・アイコン・飾り枠・Lv・点・日時・順位)。
--   breeder_id・identity_key・記録の id は出さない。人を押したときの目印 person は、IDから作った元へ戻せない16字(md5 の頭)。
--   me_id は、自分の行に印を付けるためにアプリが自分のIDを渡すだけ。答えには入らない。
--
-- 戻し方: drop function public.rhythm_rank_all_songs(text,text), public.rhythm_rank_all_recent(text,integer),
--           public.rhythm_rank_all_people(text,text), public.rhythm_rank_all_person(text,text,text);
--         drop function rhythm_private.chart_places(), rhythm_private.people(), rhythm_private.person_mark(text); drop schema rhythm_private;

begin;

do $$
begin
  if to_regclass('public.rankings') is null or to_regclass('public.rhythm_chart_resets') is null
     or to_regclass('public.rhythm_ranking_song_exclusions') is null or to_regclass('public.rhythm_identity_map') is null
     or to_regclass('public.breeder_profiles') is null then
    raise exception '土台(rankings / rhythm_chart_resets / rhythm_ranking_song_exclusions / rhythm_identity_map / breeder_profiles)のどれかがありません';
  end if;
  if to_regprocedure('public.rhythm_party_precise(jsonb)') is null then
    raise exception 'rhythm_party_precise がありません。先に RHYTHM_JM_TIEBREAK_APPLY.sql を適用してください';
  end if;
end $$;

create schema if not exists rhythm_private;
grant usage on schema rhythm_private to anon, authenticated;

create or replace function rhythm_private.person_mark(person_key text)
returns text language sql immutable set search_path = '' as $$
  select left(md5('mh-rhythm-person:' || person_key), 16);
$$;

create or replace function rhythm_private.chart_places()
returns table(person_key text, song_id text, difficulty_id text, score bigint, at timestamptz, place integer, players integer)
language sql stable security invoker set search_path = '' as $$
  with cut as (
    select r.id, r.created_at, coalesce(nullif(r.user_name, ''), '名無しのブリーダー') as user_name, nullif(r.breeder_id, '') as breeder_id,
           r.score::bigint as score, public.rhythm_party_precise(r.party) as precise, r.difficulty,
           string_to_array(r.difficulty, '-') as a
      from public.rankings r
     where r.difficulty like 'Rhythm-%' and r.score is not null
  ), charts as (
    select c.id, c.created_at, c.user_name, c.breeder_id, c.score, c.precise, c.a[2] as song_id, c.a[3] as difficulty_id
      from cut c
     where c.a[3] in ('EASY','NORMAL','HARD','EXPERT','MASTER','HELL','SINGULARITY')
       and ( ( (cardinality(c.a) = 3 or (cardinality(c.a) = 4 and c.a[4] = '2'))
               and not exists (select 1 from public.rhythm_chart_resets x where x.legacy_key = 'Rhythm-' || c.a[2] || '-' || c.a[3]) )
             or exists (select 1 from public.rhythm_chart_resets x where x.current_key = c.difficulty) )
       and not exists (select 1 from public.rhythm_ranking_song_exclusions x where x.song_id = c.a[2])
  ), lists as (
    select * from charts
    union all
    select c.id, c.created_at, c.user_name, c.breeder_id, c.score, c.precise, c.song_id, 'ALL' from charts c
  ), bridged as (
    select l.*,
           min(l.breeder_id) over w as id_min, max(l.breeder_id) over w as id_max
      from lists l
    window w as (partition by l.song_id, l.difficulty_id, l.user_name)
  ), profile_names as (
    select p.user_name, min(p.breeder_id) as breeder_id
      from public.breeder_profiles p where p.user_name is not null and btrim(p.user_name) <> ''
     group by p.user_name having count(*) = 1
  ), known as (
    select b.*,
           coalesce(b.breeder_id, case when b.id_min = b.id_max then b.id_min end, n.breeder_id, m.merged_breeder_id, 'name:' || b.user_name) as person_key
      from bridged b
      left join profile_names n on n.user_name = b.user_name
      left join public.rhythm_identity_map m on m.user_name = b.user_name
  ), bests as (
    select distinct on (k.song_id, k.difficulty_id, k.person_key) k.*
      from known k
     order by k.song_id, k.difficulty_id, k.person_key, k.score desc, k.precise desc, k.created_at asc, k.id asc
  )
  select b.person_key, b.song_id, b.difficulty_id, b.score, b.created_at,
         (row_number() over (partition by b.song_id, b.difficulty_id order by b.score desc, b.precise desc, b.created_at asc, b.id asc))::integer,
         (count(*) over (partition by b.song_id, b.difficulty_id))::integer
    from bests b;
$$;

-- その人の「いまの見た目」。プロフィール表に登録があればそれ、無ければいちばん新しい記録の物
create or replace function rhythm_private.people()
returns table(person_key text, user_name text, icon text, profile_frame text, level integer)
language sql stable security invoker set search_path = '' as $$
  with profile_names as (
    select p.user_name, min(p.breeder_id) as breeder_id
      from public.breeder_profiles p where p.user_name is not null and btrim(p.user_name) <> ''
     group by p.user_name having count(*) = 1
  ), rows as (
    select r.id, r.created_at, coalesce(nullif(r.user_name, ''), '名無しのブリーダー') as user_name, r.icon, r.profile_frame, r.level,
           coalesce(nullif(r.breeder_id, ''), n.breeder_id, m.merged_breeder_id, 'name:' || coalesce(nullif(r.user_name, ''), '名無しのブリーダー')) as person_key
      from public.rankings r
      left join profile_names n on n.user_name = r.user_name
      left join public.rhythm_identity_map m on m.user_name = r.user_name
     where r.difficulty like 'Rhythm-%' and r.score is not null
  ), latest as (
    select r.person_key,
           (array_agg(r.user_name order by r.created_at desc, r.id desc))[1] as user_name,
           (array_agg(r.icon order by r.created_at desc, r.id desc))[1] as icon,
           (array_agg(r.profile_frame order by r.created_at desc, r.id desc) filter (where r.profile_frame is not null))[1] as profile_frame,
           (array_agg(r.level order by r.created_at desc, r.id desc))[1] as level
      from rows r group by r.person_key
  )
  select l.person_key, coalesce(nullif(btrim(p.user_name), ''), l.user_name)::text, coalesce(p.icon, l.icon)::text,
         (case when p.breeder_id is not null then p.profile_frame else l.profile_frame end)::text, l.level::integer
    from latest l left join public.breeder_profiles p on p.breeder_id = l.person_key;
$$;

create or replace function public.rhythm_rank_all_songs(me_id text default null, me_name text default null)
returns jsonb language sql stable security invoker set search_path = '' as $$
  with c as materialized (select * from rhythm_private.chart_places()),
  p as materialized (select * from rhythm_private.people()),
  mine as (select c.* from c where c.person_key in (me_id, 'name:' || me_name)),
  last as (select c.song_id, c.difficulty_id, max(c.at) as at from c group by 1, 2)
  select coalesce(jsonb_agg(jsonb_build_object(
           'song', t.song_id, 'diff', t.difficulty_id, 'players', t.players, 'last', l.at,
           'top', jsonb_build_object('person', rhythm_private.person_mark(t.person_key), 'name', p.user_name, 'icon', p.icon, 'frame', p.profile_frame, 'score', t.score),
           'myPlace', m.place, 'myScore', m.score) order by t.players desc, l.at desc, t.song_id, t.difficulty_id), '[]'::jsonb)
    from c t
    join last l on l.song_id = t.song_id and l.difficulty_id = t.difficulty_id
    left join p on p.person_key = t.person_key
    left join lateral (select x.place, x.score from mine x where x.song_id = t.song_id and x.difficulty_id = t.difficulty_id order by x.place limit 1) m on true
   where t.place = 1;
$$;

create or replace function public.rhythm_rank_all_recent(only_difficulty text default null, max_rows integer default 60)
returns jsonb language sql stable security invoker set search_path = '' as $$
  with r as (
    select c.* from rhythm_private.chart_places() c
     where c.difficulty_id <> 'ALL' and (only_difficulty is null or c.difficulty_id = only_difficulty)
     order by c.at desc, c.song_id, c.difficulty_id, c.person_key
     limit least(greatest(coalesce(max_rows, 60), 1), 200)
  ), p as materialized (select * from rhythm_private.people())
  select coalesce(jsonb_agg(jsonb_build_object(
           'person', rhythm_private.person_mark(r.person_key), 'name', p.user_name, 'icon', p.icon, 'frame', p.profile_frame,
           'song', r.song_id, 'diff', r.difficulty_id, 'score', r.score, 'place', r.place, 'players', r.players, 'at', r.at)
           order by r.at desc, r.song_id, r.difficulty_id, r.person_key), '[]'::jsonb)
    from r left join p on p.person_key = r.person_key;
$$;

create or replace function public.rhythm_rank_all_people(me_id text default null, me_name text default null)
returns jsonb language sql stable security invoker set search_path = '' as $$
  with g as (
    select c.person_key, count(distinct c.song_id) as songs, count(*) as charts, count(*) filter (where c.place = 1) as firsts, max(c.at) as at
      from rhythm_private.chart_places() c where c.difficulty_id <> 'ALL' group by c.person_key
  ), p as materialized (select * from rhythm_private.people())
  select coalesce(jsonb_agg(jsonb_build_object(
           'person', rhythm_private.person_mark(g.person_key), 'name', p.user_name, 'icon', p.icon, 'frame', p.profile_frame, 'level', p.level,
           'songs', g.songs, 'charts', g.charts, 'firsts', g.firsts, 'last', g.at,
           'me', coalesce(g.person_key in (me_id, 'name:' || me_name), false)) order by g.songs desc, g.firsts desc, g.at desc), '[]'::jsonb)
    from g left join p on p.person_key = g.person_key;
$$;

create or replace function public.rhythm_rank_all_person(person text, me_id text default null, me_name text default null)
returns jsonb language sql stable security invoker set search_path = '' as $$
  with c as materialized (select * from rhythm_private.chart_places() x where x.difficulty_id <> 'ALL'),
  k as (select d.person_key from (select distinct c.person_key from c) d where rhythm_private.person_mark(d.person_key) = person limit 1),
  mine as (select c.* from c where c.person_key in (me_id, 'name:' || me_name))
  select (select jsonb_build_object(
           'person', person, 'name', p.user_name, 'icon', p.icon, 'frame', p.profile_frame, 'level', p.level,
           'me', coalesce(k.person_key in (me_id, 'name:' || me_name), false),
           'rows', (select coalesce(jsonb_agg(jsonb_build_object(
                      'song', t.song_id, 'diff', t.difficulty_id, 'score', t.score, 'place', t.place, 'players', t.players, 'at', t.at,
                      'myPlace', m.place, 'myScore', m.score) order by t.at desc, t.song_id, t.difficulty_id), '[]'::jsonb)
                      from c t
                      left join lateral (select x.place, x.score from mine x where x.song_id = t.song_id and x.difficulty_id = t.difficulty_id order by x.place limit 1) m on true
                     where t.person_key = k.person_key))
            from k left join rhythm_private.people() p on p.person_key = k.person_key);
$$;

revoke all on function rhythm_private.person_mark(text), rhythm_private.chart_places(), rhythm_private.people(),
  public.rhythm_rank_all_songs(text, text), public.rhythm_rank_all_recent(text, integer),
  public.rhythm_rank_all_people(text, text), public.rhythm_rank_all_person(text, text, text) from public;
grant execute on function rhythm_private.person_mark(text), rhythm_private.chart_places(), rhythm_private.people(),
  public.rhythm_rank_all_songs(text, text), public.rhythm_rank_all_recent(text, integer),
  public.rhythm_rank_all_people(text, text), public.rhythm_rank_all_person(text, text, text) to anon, authenticated;

-- 確かめ: アプリの役(anon)で4つとも読めること・答えの中に内部の id が無いこと
do $$
declare
  songs jsonb; recent jsonb; people jsonb; person jsonb;
begin
  set local role anon;
  songs := public.rhythm_rank_all_songs(); recent := public.rhythm_rank_all_recent(); people := public.rhythm_rank_all_people();
  person := public.rhythm_rank_all_person(people -> 0 ->> 'person');
  reset role;
  if jsonb_typeof(songs) <> 'array' or jsonb_typeof(recent) <> 'array' or jsonb_typeof(people) <> 'array' then
    raise exception '答えの形が違います';
  end if;
  if exists (select 1 from public.rankings r where r.difficulty like 'Rhythm-%' and length(r.breeder_id) >= 8
              and position(r.breeder_id in songs::text || recent::text || people::text || coalesce(person::text, '')) > 0) then
    raise exception '答えの中に breeder_id が入っています';
  end if;
end $$;

commit;

-- API に新しい関数を知らせる
notify pgrst, 'reload schema';

-- 目で見る確かめ(数だけ)
select jsonb_array_length(public.rhythm_rank_all_songs()) as charts, jsonb_array_length(public.rhythm_rank_all_recent()) as recent,
       jsonb_array_length(public.rhythm_rank_all_people()) as people,
       pg_size_pretty(octet_length(public.rhythm_rank_all_songs()::text)::bigint) as songs_size;
