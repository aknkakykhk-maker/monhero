-- RANKINGS_SCORE_WIDE_APPLY.sql を戻す: public.rankings.score を numeric から bigint へ(r1226-089)。
-- 行は1つも消さない・点の値は変えない。途中で1つでも合わなければ、全部が元に戻る(1つのトランザクション)。
-- ★bigint の上限(約922京)を超える記録が1件でも入った後は、戻せない(戻すとその点が入らない)。その時は、件数を言って何もせず止まる。
--   画面の側はどちらの型でも同じに読むので、その時は戻さずにおく。
-- 止まる時間・試し方は、適用の SQL と同じ。
begin;
set local lock_timeout = '5s';
set local statement_timeout = '60s';
lock table public.rankings in share row exclusive mode; -- 書き込みだけ止める(読むのは、型を替える所まで続く)

-- ---- 1. いまの姿が、思ったとおりか。違えば何もしない ----
create temporary table sw_expect (view_name text primary key, print text) on commit drop;
insert into sw_expect values
  ('rhythm_scores', '1a5fd3dc81'),
  ('rhythm2_scores', '8774f6ae56'),
  ('rhythm_identity_map', 'c067a5faec'),
  ('rhythm_identified_scores', '50f2c03897'),
  ('rhythm2_identified_scores', '130a14090f'),
  ('rhythm_song_bests', '6d0358c8b1'),
  ('rhythm2_song_bests', 'c3d786d8c3'),
  ('rhythm_total_rankings', '5c9cc238ed'),
  ('rhythm2_total_rankings', '070d90be00');

create temporary table sw_views on commit drop as
with recursive deps as (
  select 'public.rankings'::regclass::oid as oid, 0 as depth
  union
  select r.ev_class, deps.depth + 1 from deps
    join pg_depend d on d.refclassid = 'pg_class'::regclass and d.refobjid = deps.oid and d.classid = 'pg_rewrite'::regclass
    join pg_rewrite r on r.oid = d.objid
   where r.ev_class <> deps.oid and deps.depth < 20
)
select c.oid as view_oid, c.relname::text as view_name, n.nspname::text as schema_name, c.relkind::text as kind, max(deps.depth) as depth,
       min(deps.depth) = 1 as direct, pg_get_viewdef(c.oid, true) as definition, pg_get_viewdef(c.oid, true) as new_def,
       array_to_string(c.reloptions, ', ') as opts, pg_get_userbyid(c.relowner)::text as owner, obj_description(c.oid, 'pg_class') as note,
       (select string_agg(a.attname || ' ' || format_type(a.atttypid, a.atttypmod), ', ' order by a.attnum) from pg_attribute a where a.attrelid = c.oid and a.attnum > 0) as cols,
       null::text as content
  from deps join pg_class c on c.oid = deps.oid join pg_namespace n on n.oid = c.relnamespace
 where deps.depth > 0 group by c.oid, n.nspname;

create temporary table sw_grants on commit drop as
select v.view_name, a.grantee, a.privilege_type, a.is_grantable
  from sw_views v join pg_class c on c.oid = v.view_oid cross join lateral aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))) a;

create temporary table sw_table on commit drop as
select (select count(*) from public.rankings) as rows, (select md5(string_agg(id::text || ' ' || score::text, ',' order by id)) from public.rankings) as scores,
       (select md5(string_agg(md5((to_jsonb(r) - 'score')::text), ',' order by r.id)) from public.rankings r) as others,
       (select string_agg(pg_get_indexdef(indexrelid) || indisvalid, ';' order by indexrelid::regclass::text) from pg_index where indrelid = 'public.rankings'::regclass) as indexes,
       (select string_agg(to_jsonb(p)::text, ';' order by policyname) from pg_policies p where schemaname = 'public' and tablename = 'rankings') as policies,
       (select concat_ws(' ', relrowsecurity, relforcerowsecurity, relowner, relacl::text) from pg_class where oid = 'public.rankings'::regclass) as rights,
       (select string_agg(a.attname || a.attnotnull || coalesce(pg_get_expr(d.adbin, d.adrelid), '') || case when a.attname = 'score' then '' else format_type(a.atttypid, a.atttypmod) end, ';' order by a.attnum)
          from pg_attribute a left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum where a.attrelid = 'public.rankings'::regclass and a.attnum > 0 and not a.attisdropped) as columns;

do $$
declare n integer; bad text; v record;
begin
  select format_type(atttypid, atttypmod) into bad from pg_attribute where attrelid = 'public.rankings'::regclass and attname = 'score';
  if bad is distinct from 'numeric' then raise exception 'score が numeric ではありません(%)。何も変えていません', bad; end if;
  select count(*) into n from public.rankings where score > 9223372036854775807;
  if n > 0 then raise exception '戻せません: bigint に入らない点の記録が % 件あります。何も変えていません', n; end if;
  select string_agg(coalesce(v2.view_name, e.view_name), '・') into bad
    from sw_views v2 full join sw_expect e on e.view_name = v2.view_name
   where v2.schema_name is distinct from 'public' or v2.kind is distinct from 'v'
      or left(md5(regexp_replace(v2.definition, '\s+', '', 'g')), 10) is distinct from e.print;
  if bad is not null then raise exception 'ビューの姿が思ったとおりではありません: %。何も変えていません', bad; end if;
  -- rankings を直に読む関数は、型が替わっても答えが同じと分かっている3つだけ(点を bigint で読む・点が空かだけを見る)
  select string_agg(p.oid::regprocedure::text, '・') into bad from pg_proc p join pg_namespace s on s.oid = p.pronamespace
   where s.nspname not in ('pg_catalog', 'information_schema') and s.nspname !~ '^pg_' and p.prosrc ~ '\mrankings\M'
     and (s.nspname || '.' || p.proname, left(md5(regexp_replace(pg_get_functiondef(p.oid), '\s+', '', 'g')), 10)) not in
         (('rhythm_private.chart_places', '3f2e6774bf'), ('rhythm_private.people', '749dd01775'), ('public.rhythm_event_song_bests_bonus', 'd00d3fcbb5'));
  if bad is not null then raise exception 'rankings を読む、知らない関数があります: %。何も変えていません', bad; end if;
  update sw_views set new_def = replace(definition, E'\n        CASE\n            WHEN difficulty ~~ ''Rhythm-%''::text THEN score::bigint\n            ELSE NULL::bigint\n        END AS score,\n', E'\n    score,\n') where direct;
  select count(*) into n from sw_views where direct and new_def = definition;
  if n > 0 then raise exception '書き替える所が見つかりません。何も変えていません'; end if;
  -- 中身の控え(あとで比べる)
  for v in select * from sw_views loop
    execute format('update sw_views set content = (select count(*) || md5(coalesce(string_agg(md5(t::text), '','' order by md5(t::text)), '''')) from public.%I t) where view_name = %L', v.view_name, v.view_name);
  end loop;
end $$;
create temporary table sw_places on commit drop as select md5(string_agg(md5(t::text), ',' order by md5(t::text))) as x from rhythm_private.chart_places() t;

-- ---- 2. ビューを落とし、型を替える ----
do $$ declare v record; begin
  for v in select * from sw_views order by depth desc, view_name loop execute format('drop view public.%I', v.view_name); end loop; -- 知らない物がぶら下がっていれば、ここで止まる
end $$;
alter table public.rankings drop constraint rankings_score_range;
alter table public.rankings alter column score type bigint;
comment on column public.rankings.score is 'ラン1回のスコア。難易度・WAVE・残りターンの倍率が乗って数百億になるため bigint。';

-- ---- 3. ビューを作り直す(持ち主・説明・許可も) ----
do $$ declare v record; g record; begin
  for v in select * from sw_views order by depth, view_name loop
    execute format('create view public.%I %s as %s', v.view_name, case when v.opts is null then '' else 'with (' || v.opts || ')' end, v.new_def);
    execute format('alter view public.%I owner to %I', v.view_name, v.owner);
    if v.note is not null then execute format('comment on view public.%I is %L', v.view_name, v.note); end if;
    -- 新しい物に初めから付く許可を外してから、元の許可を付ける
    for g in select distinct a.grantee from pg_class c cross join lateral aclexplode(c.relacl) a where c.oid = format('public.%I', v.view_name)::regclass loop
      execute format('revoke all on public.%I from %s', v.view_name, case when g.grantee = 0 then 'public' else quote_ident(pg_get_userbyid(g.grantee)) end);
    end loop;
    for g in select * from sw_grants where view_name = v.view_name loop
      execute format('grant %s on public.%I to %s%s', g.privilege_type, v.view_name, case when g.grantee = 0 then 'public' else quote_ident(pg_get_userbyid(g.grantee)) end, case when g.is_grantable then ' with grant option' else '' end);
    end loop;
  end loop;
end $$;
analyze public.rankings;

-- ---- 4. 前と同じか。1つでも違えば、全部元に戻る ----
do $$ declare v record; c record; now_content text; bad text; begin
  select string_agg(k, '・') into bad from (
    select 'score の型' as k where (select format_type(atttypid, atttypmod) from pg_attribute where attrelid = 'public.rankings'::regclass and attname = 'score') <> 'bigint'
    union all select '件数' from sw_table where rows <> (select count(*) from public.rankings)
    union all select '点' from sw_table where scores is distinct from (select md5(string_agg(id::text || ' ' || score::text, ',' order by id)) from public.rankings)
    union all select 'ほかの列' from sw_table where others is distinct from (select md5(string_agg(md5((to_jsonb(r) - 'score')::text), ',' order by r.id)) from public.rankings r)
    union all select '索引' from sw_table where indexes is distinct from (select string_agg(pg_get_indexdef(indexrelid) || indisvalid, ';' order by indexrelid::regclass::text) from pg_index where indrelid = 'public.rankings'::regclass)
    union all select '読み書きの決まり' from sw_table where policies is distinct from (select string_agg(to_jsonb(p)::text, ';' order by policyname) from pg_policies p where schemaname = 'public' and tablename = 'rankings')
    union all select '表の許可' from sw_table where rights is distinct from (select concat_ws(' ', relrowsecurity, relforcerowsecurity, relowner, relacl::text) from pg_class where oid = 'public.rankings'::regclass)
    union all select '列の形' from sw_table where columns is distinct from (select string_agg(a.attname || a.attnotnull || coalesce(pg_get_expr(d.adbin, d.adrelid), '') || case when a.attname = 'score' then '' else format_type(a.atttypid, a.atttypmod) end, ';' order by a.attnum)
          from pg_attribute a left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum where a.attrelid = 'public.rankings'::regclass and a.attnum > 0 and not a.attisdropped)
    union all select '全曲の順位' from sw_places where x is distinct from (select md5(string_agg(md5(t::text), ',' order by md5(t::text))) from rhythm_private.chart_places() t)
  ) t;
  if bad is not null then raise exception '前と違う所があります: %。全部元に戻します', bad; end if;
  for v in select * from sw_views loop
    select pg_get_viewdef(o.oid, true) as def, array_to_string(o.reloptions, ', ') as opts, pg_get_userbyid(o.relowner)::text as owner, obj_description(o.oid, 'pg_class') as note, o.relacl, o.relowner,
           (select string_agg(a.attname || ' ' || format_type(a.atttypid, a.atttypmod), ', ' order by a.attnum) from pg_attribute a where a.attrelid = o.oid and a.attnum > 0) as cols
      into c from pg_class o where o.oid = format('public.%I', v.view_name)::regclass;
    execute format('select count(*) || md5(coalesce(string_agg(md5(t::text), '','' order by md5(t::text)), '''')) from public.%I t', v.view_name) into now_content;
    if c.def is distinct from v.new_def or c.cols is distinct from v.cols or c.opts is distinct from v.opts or c.owner is distinct from v.owner or c.note is distinct from v.note or now_content is distinct from v.content
       or exists ((select grantee, privilege_type, is_grantable from sw_grants where view_name = v.view_name except select grantee, privilege_type, is_grantable from aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))))
            union all (select grantee, privilege_type, is_grantable from aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))) except select grantee, privilege_type, is_grantable from sw_grants where view_name = v.view_name))
    then raise exception 'ビュー % が前と違います。全部元に戻します', v.view_name; end if;
  end loop;
end $$;

notify pgrst, 'reload schema'; -- ゲームからの口に、新しい型を知らせる
select (select rows from sw_table) as 記録の数, (select format_type(atttypid, atttypmod) from pg_attribute where attrelid = 'public.rankings'::regclass and attname = 'score') as 点の型,
       (select count(*) from sw_views) as 作り直したビュー, '前と同じ事を確かめた' as 結果;
commit;
