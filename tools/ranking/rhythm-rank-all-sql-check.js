#!/usr/bin/env node
// モンヒロビートの「全曲の一覧・最近の記録・人から見る」の SQL(RHYTHM_RANK_ALL_APPLY.sql・2026-12-24)を、手元の PostgreSQL で確かめる。
//   ① 二度流しても通り、既存のビュー・関数・rankings には何も起きない
//   ② ★いまの「この曲」の表(rhythm-list.js の rhythmRankingDedupeByUser)と、全部の譜面・全難易度で、並び・点・人数・名前が同じ
//      (改名・同名の別人・IDの無い古い記録・同点・…-2 の鍵・作り直した譜面を混ぜた作り物の記録で比べる)
//   ③ 除外の曲は出ない・自分の順位・答えに内部の id が無い・anon が呼べる・速さ
// 使い方: node tools/ranking/rhythm-rank-all-sql-check.js [記録の数(既定 5000)]
'use strict';
const { spawnSync } = require('child_process'); const fs = require('fs'), path = require('path'), os = require('os');
const ROOT = path.resolve(__dirname, '../..'), SQL_DIR = path.join(ROOT, 'docs/sql/rankings'), DB = 'monhero_rank_all_check';
const NEW = 'RHYTHM_RANK_ALL_APPLY.sql', N = Number(process.argv[2]) || 5000;
let failed = 0; const check = (name, ok, d = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${d ? ` — ${d}` : ''}`); if (!ok) failed++; };
const body = fs.readFileSync(path.join(SQL_DIR, NEW), 'utf8').replace(/--[^\n]*/g, '');
check('SQL の本文に、記録や既存の物を消す・書き換える文が無い', !/\b(delete|update|truncate|alter|insert|drop)\b/i.test(body.replace(/alter table rhythm_private\.mark_secret enable row level security/, '').replace(/insert into rhythm_private\.mark_secret/, '')));
check('秘密の値は本文に無く、流した時に作る', /gen_random_uuid\(\)/.test(body) && !/'[0-9a-f]{16,}'|\\x[0-9a-f]{8,}/i.test(body));
const has = (c) => spawnSync('sh', ['-c', `command -v ${c}`]).status === 0;
if (!has('psql') || !has('pg_ctlcluster') || (process.getuid && process.getuid() !== 0)) { console.log('SKIP: PostgreSQL を動かせないので、本文だけ見ました'); process.exit(failed ? 1 : 0); }
const sh = (c) => spawnSync('sh', ['-c', c], { encoding: 'utf8' }); if (!/online/.test(sh('pg_lsclusters').stdout || '')) sh('pg_ctlcluster 16 main start');
const psql = (args, input) => spawnSync('su', ['postgres', '-c', `psql ${args}`], { encoding: 'utf8', input, maxBuffer: 1 << 28 });
const run = (sql) => psql(`-v ON_ERROR_STOP=1 -q -d ${DB}`, sql); const query = (sql) => { const r = psql(`-tA -v ON_ERROR_STOP=1 -d ${DB}`, sql); if (r.status) throw new Error(r.stderr); return r.stdout.trim(); };

// ---- いまの表の JS をそのまま取り出す ----
const listJs = fs.readFileSync(path.join(ROOT, 'monster-hero/data/rhythm-list.js'), 'utf8'), sbJs = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/26-supabase.jsx'), 'utf8');
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error(`取り出せない: ${a}`); return s.slice(i, j); };
const app = new Function(`let _breederProfileById=new Map(),_breederProfileByName=new Map();const _recordIdByName=new Map();const normalizeProfileFrameId=x=>x||'none';const recordFrameFor=()=>null;
${cut(sbJs, 'const setBreederProfiles =', 'const sbFetchBreederProfiles')}
${cut(sbJs, 'const latestBreederProfileFor =', '\nconst directBreederIdOf')}
${cut(sbJs, 'const directBreederIdOf =', '\n};\n')}\n};
${cut(sbJs, 'const breederIdBridgeFrom =', '\n};\n')}\n};
${cut(sbJs, 'const resolveBreederIdFor =', '\n};\n')}\n};
${cut(sbJs, 'const applyLatestBreederProfile =', '\n};\n')}\n};
${cut(listJs, 'const rhythmRankingRowPrecise=', '// Supabaseの生の行を画面表示用の形へ整える')}
return {setBreederProfiles,rhythmRankingDedupeByUser,applyLatestBreederProfile};`)();

// ---- 作り物の記録 ----
let seed = Number(process.env.SEED) || 20261224; const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; const pick = (a) => a[Math.floor(rnd() * a.length)];
const people = Array.from({ length: 40 }, (_, i) => ({ id: `breeder-${1000 + i}`, names: i % 6 === 0 ? [`旧名${i}`, `新名${i}`] : [i === 7 || i === 8 ? '同じ名前' : `人${i}`], noId: i % 9 === 4 })); // noId = IDの無い記録しか無い人
const DIFFS = ['EASY', 'NORMAL', 'HARD', 'EXPERT', 'MASTER', 'HELL', 'SINGULARITY'], songs = [...Array.from({ length: 70 }, (_, i) => `song_${i}`), 'zenbu_hissatsuwaza'];
const T0 = Date.parse('2026-09-05T00:00:00Z'), rows = [];
for (let i = 0; i < N; i++) {
  const p = pick(people), s = pick(songs), d = pick(DIFFS), t = T0 + Math.floor(rnd() * 100 * 86400e3 / 60e3) * 60e3, old = t < T0 + 10 * 86400e3; let key = `Rhythm-${s}-${d}`;
  if (s === 'zenbu_hissatsuwaza' && d === 'HELL' && rnd() < 0.6) key += '-r2'; else if (rnd() < 0.02) key += '-2';
  rows.push({ id: i + 1, created_at: new Date(t).toISOString(), user_name: p.names[p.names.length > 1 && t > T0 + 50 * 86400e3 ? 1 : 0], breeder_id: p.noId || (old && rnd() < 0.7) ? null : p.id, score: 990000 - Math.floor(rnd() * 12) * 10000, precise: old ? null : Math.floor(rnd() * 5), difficulty: key, level: 1 + (i % 50) });
}
const profiles = people.filter((p, i) => i % 3 !== 1 && !p.noId).map((p) => ({ breeder_id: p.id, user_name: p.names[p.names.length - 1], icon: 'Mocchi', profile_frame: 'gold' }));
const q = (v) => (v === null || v === undefined ? 'null' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
const BASE = `do $$ begin if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if; if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if; end $$;
create table public.rankings (id bigint generated by default as identity primary key, created_at timestamptz not null default now(), user_name text, hero text, party jsonb, score integer, level integer, icon text, difficulty text, clear_id text, reached_wave integer, turns integer, breeder_id text);
alter table public.rankings enable row level security; create policy r on public.rankings for select using (true); grant usage on schema public to anon, authenticated; grant select, insert on public.rankings to anon, authenticated;`;
const ROWS = `insert into public.rankings(id, created_at, user_name, party, score, level, icon, difficulty, breeder_id) values
${rows.map((r) => `(${r.id},${q(r.created_at)},${q(r.user_name)},${r.precise === null ? 'null' : `'[{"precise":${r.precise}}]'`},${r.score},${r.level},'Suezo',${q(r.difficulty)},${q(r.breeder_id)})`).join(',\n')};`;
const CHAIN = ['RHYTHM_TOTAL_APPLY.sql', 'RHYTHM_EVENT_APPLY.sql', 'RHYTHM_EVENT_DETAIL_APPLY.sql', 'RHYTHM_EVENT_BONUS_APPLY.sql', 'RHYTHM_WEEK_TOTAL_APPLY.sql', 'RANKINGS_SCORE_BIGINT_APPLY.sql', '../bond-levels/BOND_LEVELS_APPLY.sql', 'PROFILE_FRAME_APPLY.sql', 'PROFILE_LOOK_ALL_APPLY.sql', 'RHYTHM_CHART_RESET_APPLY.sql', 'RHYTHM_JM_TIEBREAK_APPLY.sql'];
const PRINT = `select md5(string_agg(x,'|' order by x)) from (select c.relname||pg_get_viewdef(c.oid) x from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='v' union all select p.proname||pg_get_functiondef(p.oid) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname not like 'rhythm_rank_all_%' union all select r::text from public.rankings r) t`;
const t0 = Date.now(), lap = (n) => { if (process.env.LAP) console.log(`  ${n} ${Date.now() - t0}ms`); };
try {
  psql(`-q -c "drop database if exists ${DB}"`); psql(`-q -c "create database ${DB}"`);
  let r = run(BASE); check('本番をまねた空の表を作る', r.status === 0, r.stderr.slice(0, 200)); // 記録は土台の SQL を当てたあとで入れる(先に入れると、既存の SQL の中の確かめに時間がかかる)
  for (const f of CHAIN) { r = run(fs.readFileSync(path.join(SQL_DIR, f), 'utf8')); if (r.status) check(`土台の SQL: ${f}`, false, r.stderr.slice(0, 300)); }
  r = run(`${ROWS}\nanalyze;`); check('作り物の記録を入れる', r.status === 0, r.stderr.slice(0, 200));
  r = run(profiles.map((p) => `insert into public.breeder_profiles(breeder_id,user_name,icon,profile_frame) values (${q(p.breeder_id)},${q(p.user_name)},'Mocchi','gold') on conflict do nothing;`).join('\n')); check('土台がそろう', r.status === 0, r.stderr.slice(0, 200));
  lap('土台'); const before = query(PRINT); const sql = fs.readFileSync(path.join(SQL_DIR, NEW), 'utf8');
  r = run(sql); check('新しい SQL が通る', r.status === 0, r.stderr.slice(0, 400)); r = run(sql); check('二度流しても通る', r.status === 0, r.stderr.slice(0, 300));
  check('既存のビュー・関数・記録は何も変わらない', query(PRINT) === before);

  lap('SQL'); // ② いまの表と突き合わせ
  run('alter policy r on public.rankings using (id % 7 <> 0)'); r = run(sql); check('アプリに見えない行ができたら、流し直しが止まる', r.status !== 0 && /アプリに見えない行/.test(r.stderr)); run('alter policy r on public.rankings using (true)');
  app.setBreederProfiles(profiles); const as = (r2) => ({ ...r2, party: r2.precise === null ? null : [{ precise: r2.precise }] });
  const got = JSON.parse(query(`select json_agg(json_build_array(c.song_id,c.difficulty_id,c.place,c.players,c.score,p.user_name,c.person_key) order by c.song_id,c.difficulty_id,c.place) from rhythm_private.chart_places() c left join rhythm_private.people() p using (person_key)`));
  const by = new Map(); got.forEach((g) => { const k = `${g[0]}|${g[1]}`; if (!by.has(k)) by.set(k, []); by.get(k).push(g); });
  // ④ いまの表が名前のまま出す古い記録は、全部の記録でその名前のIDが1つのときだけ、総合(rhythm_identity_map)と同じくその人へ寄せる
  const idsOf = new Map(); rows.forEach((x) => { if (x.breeder_id && /^Rhythm-[^-]+-[^-]+$/.test(x.difficulty) && x.difficulty !== 'Rhythm-zenbu_hissatsuwaza-HELL') (idsOf.get(x.user_name) || idsOf.set(x.user_name, new Set()).get(x.user_name)).add(x.breeder_id); });
  const onlyId = (name) => { const v = idsOf.get(name); return v && v.size === 1 ? [...v][0] : null; };
  let lists = 0, bad = [], names = 0, total = 0, merged = 0;
  const same = (want, have) => want.length === have.length && want.every((w, i) => w.score === have[i][4] && have[i][3] === want.length && have[i][6] === (w.breeder_id || onlyId(w.user_name) || `name:${w.user_name}`));
  for (const s of songs) for (const d of [...DIFFS, 'ALL']) {
    const keys = new Set((d === 'ALL' ? DIFFS : [d]).flatMap((x) => { const k = `Rhythm-${s}-${x}${s === 'zenbu_hissatsuwaza' && x === 'HELL' ? '-r2' : ''}`; return [k, `${k}-2`]; }));
    const list = rows.filter((x) => keys.has(x.difficulty)).map(as).sort((x, y) => y.score - x.score || Date.parse(x.created_at) - Date.parse(y.created_at) || x.id - y.id);
    const have = by.get(`${s}|${d}`) || []; let want = app.rhythmRankingDedupeByUser(list); if (want.length) lists++;
    if (!same(want, have)) { // 違ってよいのは、いまの表が同じ人を旧名と今の名前の2行に分けている時だけ。④で寄せてから比べると、ぴったり同じになる
      const twice = want.filter((w) => !w.breeder_id && onlyId(w.user_name) && want.some((o) => o.breeder_id === onlyId(w.user_name)));
      const alone = new Set(want.filter((w) => !w.breeder_id).map((w) => w.user_name));
      want = app.rhythmRankingDedupeByUser(list.map((x) => (!x.breeder_id && alone.has(x.user_name) && onlyId(x.user_name) ? { ...x, breeder_id: onlyId(x.user_name) } : x)));
      if (twice.length && same(want, have)) merged++; else bad.push(`${s}-${d} ${want.length}/${have.length}`);
    }
    want.forEach((w, i) => { total++; const e = app.applyLatestBreederProfile({ userName: w.user_name, breederId: w.breeder_id || undefined }); if (have[i] && e.userName === have[i][5]) names++; });
  }
  check(`いまの「この曲」の表と、並び・点・人数・人が同じ(${lists}個の表・${total}行)`, bad.length === 0, bad.length ? bad.slice(0, 4).join(' / ') : `うち ${merged}個は、いまの表が改名した同じ人を2行に分けている所を、総合と同じく1人にまとめた分だけ違う`);
  check('名前も同じ(登録が無く改名した人だけは、総合と同じ「いちばん新しい名前」)', names / total > 0.97, `${names}/${total}`);

  lap('突き合わせ');
  // ③
  const me = people[0]; const S = JSON.parse(query(`select public.rhythm_rank_all_songs('${me.id}','x')`)), mine = got.filter((g) => g[6] === me.id);
  check('自分の順位が全部の譜面に付く', S.filter((x) => x.myPlace).length === mine.length && mine.every((g) => S.some((x) => x.song === g[0] && x.diff === g[1] && x.myPlace === g[2])), `${mine.length}譜面`);
  const P = JSON.parse(query(`select public.rhythm_rank_all_people('${me.id}','x')`)); check('人の一覧で、自分の印は1人だけ', P.filter((x) => x.me).length === 1 && P.length === new Set(got.map((g) => g[6])).size, `${P.length}人`);
  const R = JSON.parse(query('select public.rhythm_rank_all_recent()')); check('最近の記録は新しい順・60件・1人1譜面1件', R.length === 60 && R.every((x, i) => !i || R[i - 1].at >= x.at) && new Set(R.map((x) => x.person + x.song + x.diff)).size === 60);
  const one = JSON.parse(query(`select public.rhythm_rank_all_person('${P[1].person}','${me.id}','x')`)); check('人から見る: 難易度ごとの曲数・1位の数が人の一覧と同じ', DIFFS.concat('ALL').every((d) => one.rows.filter((x) => x.diff === d).length === ((P[1].by[d] || [0])[0]) && one.rows.filter((x) => x.diff === d && x.place === 1).length === ((P[1].by[d] || [0, 0])[1])) && one.rows.filter((x) => x.diff === 'ALL').every((x) => one.rows.some((y) => y.song === x.song && y.diff === x.made && y.score === x.score)), `${one.rows.length}行`);
  check('知らない人の目印では空が返る', query("select public.rhythm_rank_all_person('zzz') is null") === 't');
  check('答えに内部の id が無い', !/breeder-\d|identity|breeder_id/.test(JSON.stringify([S, P, R, one])));
  const an = psql(`-tA -v ON_ERROR_STOP=1 -d ${DB}`, `set role anon; select jsonb_array_length(public.rhythm_rank_all_songs());`); check('anon が呼べる', an.status === 0, an.stderr.slice(0, 200));
  const deny = (q2) => psql(`-tA -v ON_ERROR_STOP=1 -d ${DB}`, `set role anon; ${q2};`).status !== 0;
  check('anon は秘密の値も、中の関数も読めない', deny('select * from rhythm_private.mark_secret') && deny("select rhythm_private.person_mark('a')") && deny('select count(*) from rhythm_private.chart_places()') && deny('select count(*) from rhythm_private.people()'));
  check('anon が呼べる新しい関数は4つだけ・全部に search_path と3秒の打ち切り', query("select count(*) filter (where has_function_privilege('anon', p.oid, 'execute') and has_schema_privilege('anon', n.oid, 'usage')) || '/' || count(*) filter (where p.proconfig::text like '%search_path=%') || '/' || count(*) filter (where p.proconfig::text like '%statement_timeout=3s%') || '/' || count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'rhythm_private' or p.proname like 'rhythm_rank_all_%'") === '4/7/4/7');
  check('目印は秘密の値を知らないと作れない・流し直しても変わらない', P.every((x) => !people.some((y) => ['', 'mh-rhythm-person:'].some((h) => require('crypto').createHash('md5').update(h + y.id).digest('hex').startsWith(x.person)))) && run(sql).status === 0 && JSON.parse(query('select public.rhythm_rank_all_people()')).map((x) => x.person).join() === P.map((x) => x.person).join());
  check('最近の記録は、いくつ頼まれても200行まで', JSON.parse(query('select public.rhythm_rank_all_recent(null, 99999)')).length === 200);
  const cnt = query(fs.readFileSync(path.join(SQL_DIR, 'RHYTHM_RANK_ALL_RENAMED_COUNT.sql'), 'utf8')).split('|').map(Number); check('2行に分かれている表を数える SQL が、突き合わせの数と同じ', cnt[0] === lists && cnt[1] === merged, `${cnt.join('/')} と ${merged}`);
  run("insert into public.rhythm_ranking_song_exclusions(song_id) values ('song_3')"); check('除外の曲は出ない', !JSON.parse(query('select public.rhythm_rank_all_songs()')).some((x) => x.song === 'song_3'));
  const ms = (f) => Number((query(`explain (analyze, format text) select ${f}`).match(/Execution Time: ([\d.]+)/) || [])[1]);
  const times = ['rhythm_rank_all_songs()', 'rhythm_rank_all_recent()', 'rhythm_rank_all_people()', `rhythm_rank_all_person('${P[1].person}')`].map((f) => `${f.split('(')[0].slice(16)} ${Math.round(ms(`public.${f}`))}ms`);
  console.log(`参考: 記録 ${N}行 / ${times.join(' / ')} / 答えの大きさ 全曲 ${Math.round(JSON.stringify(S).length / 1024)}KB(${S.length}行)・人 ${Math.round(JSON.stringify(one).length / 1024)}KB`);
} catch (e) { check('途中で止まらない', false, String(e.message).slice(0, 400)); } finally { psql(`-q -c "drop database if exists ${DB}"`); }
console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK'); process.exit(failed ? 1 : 0);
