#!/usr/bin/env node
// ランキングの点の上限を広げる SQL(docs/sql/rankings/RANKINGS_SCORE_WIDE_*.sql・2026-12-26 r1226-089)を、手元の PostgreSQL で確かめる。
//   ① 本番と同じ姿の土台(既存の SQL を順に当てた物)で、適用・確かめ・戻しが通り、点・件数・順位・索引・許可・ビューの型が前と同じ
//   ② 適用の後: bigint を超える点が入り、並び順が正しい。数でない値・小数・大きすぎる点・モンヒロビートの大きい点は断る。モンヒロビートの集計は止まらない
//   ③ 思ったとおりの姿でない時・超えた点が入った後の戻しは、何も変えずに止まる
// 使い方: node tools/ranking/score-wide-sql-check.js
'use strict';
const { spawnSync } = require('child_process'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), DIR = path.join(ROOT, 'docs/sql/rankings'), DB = 'monhero_score_wide_check';
let failed = 0; const check = (name, ok, d = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${d ? ` — ${d}` : ''}`); if (!ok) failed++; };
const sqlOf = (f) => fs.readFileSync(path.join(DIR, f), 'utf8'), APPLY = sqlOf('RANKINGS_SCORE_WIDE_APPLY.sql'), BACK = sqlOf('RANKINGS_SCORE_WIDE_ROLLBACK.sql'), VERIFY = sqlOf('RANKINGS_SCORE_WIDE_VERIFY.sql');
for (const [n, s] of [['適用', APPLY], ['戻し', BACK]]) { const b = s.replace(/--[^\n]*/g, '');
  check(`${n}: 1つのトランザクションで、記録を消す・書き替える文が無い`, /^\s*begin;/.test(b) && /commit;\s*$/.test(b) && (b.match(/\bcommit;/g) || []).length === 1 && !/\b(delete\s+from|truncate|cascade)\b/i.test(b) && !/\b(update|insert into)\s+(public\.)?rankings\b/i.test(b)); }
check('確かめ: 読むだけ', !/\b(update|insert into|delete from|alter|drop|create)\s/i.test(VERIFY.replace(/--[^\n]*/g, '')));
const has = (c) => spawnSync('sh', ['-c', `command -v ${c}`]).status === 0;
if (!has('psql') || !has('pg_ctlcluster') || (process.getuid && process.getuid() !== 0)) { console.log('SKIP: PostgreSQL を動かせないので、本文だけ見ました'); process.exit(failed ? 1 : 0); }
const sh = (c) => spawnSync('sh', ['-c', c], { encoding: 'utf8' }); if (!/online/.test(sh('pg_lsclusters').stdout || '')) sh('pg_ctlcluster 16 main start');
const psql = (args, input) => spawnSync('su', ['postgres', '-c', `psql ${args}`], { encoding: 'utf8', input, maxBuffer: 1 << 28 });
const run = (sql) => psql(`-v ON_ERROR_STOP=1 -q -tA -d ${DB}`, sql), query = (sql) => { const r = run(sql); if (r.status) throw new Error(r.stderr); return r.stdout.trim(); };

const BASE = `do $$ begin if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if; if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if; end $$;
create table public.rankings (id uuid not null default gen_random_uuid() primary key, user_name text not null, difficulty text not null, score integer not null, hero text, party jsonb, created_at timestamptz default now(), level integer, icon text, clear_id text, turns integer, reached_wave integer, breeder_id text);
alter table public.rankings enable row level security; create policy r on public.rankings for select using (true); create policy w on public.rankings for insert with check (true);
grant usage on schema public to anon, authenticated; grant select, insert on public.rankings to anon, authenticated;
create unique index rankings_clear_id_unique on public.rankings (clear_id); create index d_id on public.rankings (difficulty, id desc); create index lv on public.rankings (level desc nulls last); create index d_score on public.rankings (difficulty, score desc nulls last);`;
const CHAIN = ['RHYTHM_TOTAL_APPLY', 'RHYTHM_EVENT_APPLY', 'RHYTHM_EVENT_DETAIL_APPLY', 'RHYTHM_EVENT_BONUS_APPLY', 'RHYTHM_WEEK_TOTAL_APPLY', 'RANKINGS_SCORE_BIGINT_APPLY', '../bond-levels/BOND_LEVELS_APPLY', 'PROFILE_FRAME_APPLY', 'PROFILE_LOOK_ALL_APPLY',
  'RHYTHM_JM_TIEBREAK_APPLY', 'RHYTHM_TICK_V2_APPLY', '../played-turns/PLAYED_TURNS_APPLY', 'RHYTHM_CHART_RESET_APPLY', 'RHYTHM_EVENT_SONG_VERSIONS_APPLY', 'RHYTHM_RANK_ALL_APPLY'];
const TOP = '2282584436247389200'; // いまの一番高い点と同じ桁
// 作り物の記録(名前・ID・点は作り物)。新しいビューに、初めから余分な許可が付く設定も本番に合わせる
const ROWS = `alter default privileges in schema public grant all on tables to anon, authenticated;
insert into public.rhythm_ranking_song_exclusions(song_id) values('song_9') on conflict do nothing;
insert into public.rankings(created_at,user_name,breeder_id,hero,party,score,level,icon,difficulty,clear_id) select now()-(g%2000)*interval '1 hour','人'||(g%60),case when g%5=0 then null else 'b'||(g%60) end,'Mocchi',jsonb_build_array(jsonb_build_object('precise',g%7)),900000+(g*7919)%100000,g%99,'Mocchi',
 'Rhythm-song_'||(g%50)||'-'||(array['EASY','NORMAL','HARD','EXPERT','MASTER','HELL','SINGULARITY'])[1+g%7]||case when g%11=0 then '-2' else '' end,'r'||g from generate_series(1,4000) g;
insert into public.rankings(created_at,user_name,breeder_id,hero,party,score,level,icon,difficulty,clear_id,turns,reached_wave) select now()-(g%2000)*interval '1 hour','人'||(g%60),'b'||(g%60),'Mocchi','[]',case when g=1 then ${TOP} when g=2 then 0 else (power(10,(g%180)/10.0)+g)::bigint end,g%99,'Mocchi',(array['Normal','Legend','Master','TacticsPro'])[1+g%4],'w'||g,g%99+1,10 from generate_series(1,3061) g; analyze;`;
// 形: 索引・制約・ビューの定義と型と許可・関数。data: 画面が受け取る JSON そのもの
const SHAPE = `select md5(string_agg(x,'|' order by x)) from (select pg_get_indexdef(indexrelid) x from pg_index where indrelid='public.rankings'::regclass union all select conname||pg_get_constraintdef(oid) from pg_constraint where conrelid='public.rankings'::regclass
 union all select attname||format_type(atttypid,atttypmod)||attnotnull from pg_attribute where attrelid='public.rankings'::regclass and attnum>0 union all select relname||pg_get_viewdef(c.oid)||coalesce(reloptions::text,'')||coalesce(obj_description(c.oid),'')||(select string_agg(a::text,',' order by a::text) from aclexplode(relacl) a) from pg_class c where relkind='v' and relnamespace='public'::regnamespace
 union all select p.proname||pg_get_functiondef(p.oid) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('public','rhythm_private')) t`;
const DATA = `set role anon; select md5(string_agg(j,'|')) from (select to_json(r)::text j from (select * from public.rankings order by score desc nulls last, id) r) t;`;
const RHYTHM = `select md5(string_agg(x,'|' order by x)) from (${['rhythm_scores', 'rhythm2_scores', 'rhythm_identified_scores', 'rhythm_song_bests', 'rhythm2_song_bests', 'rhythm_total_rankings', 'rhythm2_total_rankings', 'rhythm_private.chart_places()', 'rhythm_private.people()',
  "rhythm_event_song_bests_bonus(array['song_1','song_2'],now()-interval '60 days',now(),'{\"HELL\":0.05}')", "rhythm_event_song_bests(array['song_1','song_2'],now()-interval '60 days',now())", "rhythm_week_score_totals(now()-interval '7 days',now())", 'rhythm_total_precise()'].map((v) => `select to_json(t)::text x from ${v} t`).join(' union all ')}) z`;
const post = (difficulty, score, id) => run(`set role anon; insert into public.rankings(user_name,hero,party,difficulty,score,clear_id) select user_name,hero,party,difficulty,score,clear_id from json_populate_record(null::public.rankings, '${JSON.stringify({ user_name: '試し', hero: 'Mocchi', party: [], difficulty, clear_id: id }).slice(0, -1)},"score":${score}}');`);
try {
  psql(`-q -c "drop database if exists ${DB}"`); psql(`-q -c "create database ${DB}"`);
  let r = run(BASE); check('本番をまねた表', r.status === 0, r.stderr.slice(0, 200));
  for (const f of CHAIN) { r = run(sqlOf(`${f}.sql`)); if (r.status) check(`土台の SQL: ${f}`, false, r.stderr.slice(0, 300)); }
  r = run(ROWS); check('作り物の記録(7,061件)', r.status === 0 && query('select count(*) from public.rankings') === '7061', r.stderr.slice(0, 200));
  const all = () => [query(SHAPE), query(DATA), query(RHYTHM)].join(' '), before = all(), [shape0, data0, rhythm0] = before.split(' ');

  r = run(APPLY.replace(/commit;\s*$/, 'rollback;')); check('試しだけ(rollback)では何も変わらない', r.status === 0 && all() === before, r.stderr.slice(0, 300));
  r = run(`comment on view public.rhythm_scores is null; create or replace view public.rhythm2_scores with (security_invoker=on) as ${query("select pg_get_viewdef('public.rhythm2_scores'::regclass)").replace(/;$/, '')} and true; ${APPLY}`);
  check('ビューの姿が思ったとおりでなければ、名前を言って止まる', r.status !== 0 && /思ったとおりではありません: rhythm2_scores/.test(r.stderr), r.stderr.split('\n')[0].slice(0, 160));
  psql(`-q -c "drop database ${DB}"`); psql(`-q -c "create database ${DB}"`); run(BASE); CHAIN.forEach((f) => run(sqlOf(`${f}.sql`))); run(ROWS.replace(/now\(\)-/g, `'2026-12-20 00:00+00'::timestamptz-`));
  run('create view public.other as select score from public.rankings'); r = run(APPLY); check('知らないビューがぶら下がっていれば止まる', r.status !== 0 && /other/.test(r.stderr)); run('drop view public.other');
  run("create function public.other() returns bigint language sql as 'select max(score)::bigint from public.rankings'"); r = run(APPLY); check('rankings を直に読む知らない関数があれば止まる', r.status !== 0 && /other/.test(r.stderr)); run('drop function public.other()');

  const [s1, d1, r1] = all().split(' '), t = Date.now(); r = run(APPLY); check('適用が通る', r.status === 0, r.status ? r.stderr.slice(0, 400) : `${r.stdout.trim()}・${Date.now() - t}ms`);
  const mid = all().split(' '); check('画面が受け取る JSON(点・並び順・ほかの列)が1文字も変わらない', mid[1] === d1); check('モンヒロビートの集計・順位・イベントの答えが1文字も変わらない', mid[2] === r1);
  check('ビューの列の型は前と同じ(score は bigint・total_score は numeric)', query("select string_agg(distinct a.attname||':'||format_type(a.atttypid,a.atttypmod),',') from pg_attribute a join pg_class c on c.oid=a.attrelid where c.relkind='v' and c.relname like 'rhythm%' and a.attname in ('score','total_score')") === 'score:bigint,total_score:numeric');
  r = run(APPLY); check('二度目は、何もせず止まる', r.status !== 0 && /bigint ではありません/.test(r.stderr));
  r = run(VERIFY); check('確かめが通る', r.status === 0 && r.stdout.trim().split('\n').length === 10, r.stderr.slice(0, 200)); console.log(r.stdout.trim().replace(/^/gm, '    '));

  // 送り直しの形(JSON の数)のまま入るか
  const BIG = [1.48e19, 4.3e21, 4.31e21, 1e30, 1.2345678901234567e32]; BIG.forEach((v, i) => { r = post('Normal', JSON.stringify(v), `big${i}`); check(`バトルの ${JSON.stringify(v)} が入る`, r.status === 0, r.stderr.slice(0, 160)); });
  const top = JSON.parse(query(`set role anon; select json_agg(score order by rn) from (select score, row_number() over (order by score desc nulls last) rn from public.rankings where difficulty='Normal' order by score desc nulls last limit 6) t`));
  check('読んだ数が送った数と同じ・大きい順に並ぶ', JSON.stringify(top.slice(0, 5)) === JSON.stringify([...BIG].reverse()) && top[5] < 1e19, JSON.stringify(top));
  check('同じ記録を二度送っても1件', run(`set role anon; insert into public.rankings(user_name,difficulty,score,clear_id) values('試し','Normal',4.31e21,'big2') on conflict (clear_id) do nothing`).status === 0 && query("select count(*) from public.rankings where clear_id='big2'") === '1');
  for (const [d, v, n] of [['Normal', '"NaN"', '数でない値'], ['Normal', '"Infinity"', '無限大'], ['Normal', '1.5', '小数'], ['Normal', '1e101', '1e100 を超える点'], ['Rhythm-song_1-HELL', '1e19', 'モンヒロビートの大きすぎる点'], ['Normal', 'null', '空']]) { r = post(d, v, `bad${n}`); check(`${n}は断る`, r.status !== 0 && /rankings_score_range|null value/.test(r.stderr), r.stderr.split('\n')[0].slice(0, 120)); }
  check('大きい点が入っても、モンヒロビートの集計は止まらず同じ', query(RHYTHM) === r1 && Number(query("select count(*) from public.rhythm_scores where score > 5 and score < 9000000000000000000")) > 3000);
  r = run(BACK); check('超えた点が入った後の戻しは、件数を言って何もせず止まる', r.status !== 0 && /5 件あります/.test(r.stderr) && query("select count(*) from public.rankings where clear_id like 'big%'") === '5', r.stderr.split('\n')[0].slice(0, 160));

  run("delete from public.rankings where clear_id like 'big%'"); r = run(BACK); check('超えた点が無ければ戻せる', r.status === 0, r.stderr.slice(0, 300));
  const end = all().split(' '); check('戻すと、形も中身も適用の前と同じ', end[0] === s1 && end[1] === d1 && end[2] === r1); r = run(APPLY); check('戻した後に、もう一度適用できる', r.status === 0, r.stderr.slice(0, 300));
} finally { psql(`-q -c "drop database if exists ${DB}"`); }
console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK'); process.exit(failed ? 1 : 0);
