#!/usr/bin/env node
// 公開中のモンヒロビートの曲を、ビートクエストの技の演奏で流れる曲のくじへ足し忘れていないか(r1226-114「新曲が入ったら、くじにも足す」)。
//   node tools/mode/beat-quest-song-beats-check.js           足し忘れ・控えの古い行・曲の表が古いのを NG にする
//   node tools/mode/beat-quest-song-beats-check.js --list     くじに無い曲と、その理由の一覧
// 公開中の曲は、くじ(BEAT_QUEST_SONG_POOL)に有るか、外す理由が tools/mode/beat-quest-song-skip.json に書いてあるかのどちらか。
// 新曲を「決まるまで待つ」で控えに足さない(waiting は、この決めより前からある曲だけ。数を増やすと NG)。足し方は rhythm-song-add スキル §9-4
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..'), read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8'), P = 'monster-hero/src/parts/39-beat-quest-';
const WAITING_MAX = 72; // 決めた時(2026-12-27)に返事待ちだった曲の数。減らすのはよいが、増やさない
const judge = ({ released, pool, skip }) => {
  const bad = [], why = skip.skip || {}, wait = skip.waiting || [];
  for (const id of released) if (!pool.has(id) && !why[id] && !wait.includes(id)) bad.push(`${id}: くじに無く、外す理由も書いていない(足し方は rhythm-song-add スキル §9-4)`);
  for (const id of [...Object.keys(why), ...wait]) if (pool.has(id)) bad.push(`${id}: くじに有るのに、外す曲の控えに残っている`); else if (!released.includes(id)) bad.push(`${id}: 公開中の曲に無い id が、外す曲の控えにある`);
  for (const [id, w] of Object.entries(why)) if (typeof w !== 'string' || w.trim().length < 8) bad.push(`${id}: 外す理由が短すぎる`); else if (wait.includes(id)) bad.push(`${id}: 理由と返事待ちの両方にある`);
  if (wait.length > WAITING_MAX) bad.push(`返事待ちの曲が増えている(${wait.length}曲・${WAITING_MAX}曲まで)。新曲は、くじに足すか、外す理由を書く`);
  return bad;
};
const list = read('monster-hero/data/rhythm-list.js'), from = list.indexOf('const RHYTHM_DEMO_SONG_IDS'), ids = [...list.slice(from, list.indexOf(']);', from)).matchAll(/^\s*'([^']+)',/gm)].map((m) => m[1]);
const ctx = vm.createContext({ Object, Array, Set, Math, console });
const pick = read(`${P}song-pick.jsx`).split('\n').filter((l) => /^const BEAT_QUEST_SONG_(OFF|POOL) =/.test(l)).join('\n');
vm.runInContext(`${read(`${P}song-beats.jsx`)}\n${pick}\nthis.pool = BEAT_QUEST_SONG_POOL;`, ctx);
const pool = new Set(ctx.pool), skip = JSON.parse(read('tools/mode/beat-quest-song-skip.json'));
if (process.argv.includes('--list')) { for (const [id, w] of Object.entries(skip.skip)) console.log(`外す\t${id}\t${w}`); for (const id of skip.waiting) console.log(`返事待ち\t${id}`); process.exit(0); }
let ng = 0; const ok = (name, cond, note = '') => { if (!cond) ng++; console.log(`${cond ? 'OK' : 'NG'} ${name}${note ? `(${note})` : ''}`); };
// 見張りそのものが働くか(わざと足し忘れた形で赤くなるか)
{ const s = { skip: { b: '拍に合わないので外す' }, waiting: ['c'] }, t = (o) => judge({ released: ['a', 'b', 'c'], pool: new Set(['a']), skip: s, ...o }).length;
  ok('足し忘れ・古い控え・空の理由を見つけられる', t({}) === 0 && t({ released: ['a', 'b', 'c', '新曲'] }) === 1 && t({ pool: new Set(['a', 'b']) }) === 1 && t({ released: ['a', 'b'] }) === 1 && t({ skip: { skip: { b: '' }, waiting: ['c'] } }) >= 1 && t({ skip: { ...s, waiting: ['c', ...Array(WAITING_MAX).fill('c')] } }) === 1); }
ok('公開中の曲とくじの表を読めた', ids.length >= 100 && pool.size >= 20, `公開中 ${ids.length}曲・くじ ${pool.size}曲`);
const bad = judge({ released: ids, pool, skip });
ok('公開中の曲は、くじに有るか、外す理由が書いてある', !bad.length, bad.length ? `\n  ${bad.join('\n  ')}\n` : `くじ ${ids.filter((id) => pool.has(id)).length}・外す ${Object.keys(skip.skip).length}・返事待ち ${skip.waiting.length}`);
let same = true; try { execFileSync(process.execPath, [path.join(__dirname, 'beat-quest-song-beats-build.js'), '--check'], { stdio: 'pipe' }); } catch (_) { same = false; }
ok('曲の表は、解析と mp3 から作った物と同じ', same, same ? '' : 'node tools/mode/beat-quest-song-beats-build.js で作り直す');
console.log(ng ? `\nNG ${ng}件` : '\nすべて OK'); process.exit(ng ? 1 : 0);
