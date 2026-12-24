-- 改名した人の古い記録(IDなし)を、いまの「この曲」の表が別の人として2行に分けている表を数える(2026-12-24・r1223-198 の続き)。
-- 読み取り専用: はい(select 1つだけ)。RHYTHM_RANK_ALL_APPLY.sql を流す前でも後でも使える。名前・IDは出さず、数だけ返す。
--   boards       … 記録がある表の数(曲×難易度と、曲ごとの全難易度)
--   split_boards … うち、同じ人が旧名と今の名前の2行に分かれている表の数(新しい一覧では1人にまとまる)
--   split_songs  … その曲の数 / split_people … その人の数
with cut as (
  select r.user_name, nullif(r.breeder_id, '') as breeder_id, r.difficulty, string_to_array(r.difficulty, '-') as a
    from public.rankings r where r.difficulty like 'Rhythm-%' and r.score is not null and coalesce(r.user_name, '') <> ''
), charts as (
  select c.user_name, c.breeder_id, c.a[2] as song_id, c.a[3] as difficulty_id from cut c
   where c.a[3] in ('EASY','NORMAL','HARD','EXPERT','MASTER','HELL','SINGULARITY')
     and (((cardinality(c.a) = 3 or (cardinality(c.a) = 4 and c.a[4] = '2'))
           and not exists (select 1 from public.rhythm_chart_resets x where x.legacy_key = 'Rhythm-' || c.a[2] || '-' || c.a[3]))
          or exists (select 1 from public.rhythm_chart_resets x where x.current_key = c.difficulty))
     and not exists (select 1 from public.rhythm_ranking_song_exclusions x where x.song_id = c.a[2])
), lists as (
  select * from charts union all select user_name, breeder_id, song_id, 'ALL' from charts
), bridged as (
  select l.*, min(l.breeder_id) over w as id_min, max(l.breeder_id) over w as id_max from lists l
  window w as (partition by l.song_id, l.difficulty_id, l.user_name)
), profile_names as (
  select user_name, min(breeder_id) as breeder_id from public.breeder_profiles
   where user_name is not null and btrim(user_name) <> '' group by user_name having count(*) = 1
), now_rows as (
  select distinct b.song_id, b.difficulty_id, b.user_name,
         coalesce(b.breeder_id, case when b.id_min = b.id_max then b.id_min end, n.breeder_id) as id, m.merged_breeder_id
    from bridged b left join profile_names n on n.user_name = b.user_name left join public.rhythm_identity_map m on m.user_name = b.user_name
), split as (
  select distinct o.song_id, o.difficulty_id, o.merged_breeder_id as id from now_rows o
   where o.id is null and o.merged_breeder_id is not null
     and exists (select 1 from now_rows x where x.song_id = o.song_id and x.difficulty_id = o.difficulty_id and (x.id = o.merged_breeder_id
                  or (x.id is null and x.merged_breeder_id = o.merged_breeder_id and x.user_name <> o.user_name)))
)
select (select count(*) from (select distinct song_id, difficulty_id from lists) t) as boards,
       (select count(*) from (select distinct song_id, difficulty_id from split) t) as split_boards,
       (select count(distinct song_id) from split) as split_songs, (select count(distinct id) from split) as split_people;
