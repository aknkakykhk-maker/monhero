#!/usr/bin/env node
// 公開中のモンヒロビートの曲を、ビートクエストの技の演奏で流れる曲のくじへ足し忘れていないか(r1226-114「新曲が入ったら、くじにも足す」)。
//   node tools/mode/beat-quest-song-beats-check.js           足し忘れ・控えの古い行・曲の表が古いのを NG にする
//   node tools/mode/beat-quest-song-beats-check.js --list     くじに無い曲と、その理由の一覧
// 公開中の曲は、くじ(BEAT_QUEST_SONG_POOL)に有るか、外す理由が tools/mode/beat-quest-song-skip.json に書いてあるかのどちらか。
// 新曲を「決まるまで待つ」で控えに足さない(waiting は、この決めより前からある曲だけ。数を増やすと NG)。足し方は rhythm-song-add スキル §9-4
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..'), read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8'), P = 'monster-hero/src/parts/39-beat-quest-';
const WAITING_MAX = 56; // 返事待ちの曲の数(2026-12-27 に72。r1226-388 で short ver. がある曲の原曲を「外す」へ移して56)。減らすのはよいが、増やさない
const LONG_MS = 240000; // short ver. が無い曲は、遊ぶ長さが4分まで(ちょうどは残す・r1226-388 社長「ショートがあるやつはショートのみ。ないやつでも4分超えは省いていいよ」)
// 別の作りの版(remix など)は原曲ではないので、short ver. があっても見ない
const longOnes = ({ pool, groups, msOf }) => [...pool].flatMap((id) => {
  const g = groups.find((x) => x.some((v) => v[0] === id)), short = g && g[0][0] === id && g.find((v) => v[1] === 'short ver.');
  if (short) return [`${id}: short ver.(${short[0]})がある。くじには short だけを入れる(敵ごと・話ごとに決まっている曲なら BEAT_QUEST_SONG_OWN へ)`];
  return msOf(id) > LONG_MS ? [`${id}: 遊ぶ長さが4分を超える(${Math.round(msOf(id) / 1000)}秒)`] : [];
});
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
const pick = read(`${P}song-pick.jsx`).split('\n').filter((l) => /^const BEAT_QUEST_SONG_(OFF|OWN|READY|POOL) =/.test(l)).join('\n');
vm.runInContext(`${read(`${P}song-beats.jsx`)}\n${pick}\nthis.pool = BEAT_QUEST_SONG_POOL; this.own = BEAT_QUEST_SONG_OWN; this.ready = BEAT_QUEST_SONG_READY;`, ctx);
const rs = vm.createContext({}); vm.runInContext(`${list}\nthis.G = RHYTHM_SONG_VERSION_GROUPS; this.M = Object.fromEntries(RHYTHM_SONGS.map((s) => [s.songId, Math.max(0, ...Object.values(s.difficulties).map((d) => Number(d.durationMs) || 0))]));`, rs);
const pool = new Set(ctx.pool), skip = JSON.parse(read('tools/mode/beat-quest-song-skip.json'));
if (process.argv.includes('--list')) { for (const [id, w] of Object.entries(skip.skip)) console.log(`外す\t${id}\t${w}`); for (const id of skip.waiting) console.log(`返事待ち\t${id}`); process.exit(0); }
let ng = 0; const ok = (name, cond, note = '') => { if (!cond) ng++; console.log(`${cond ? 'OK' : 'NG'} ${name}${note ? `(${note})` : ''}`); };
// 見張りそのものが働くか(わざと足し忘れた形で赤くなるか)
{ const s = { skip: { b: '拍に合わないので外す' }, waiting: ['c'] }, t = (o) => judge({ released: ['a', 'b', 'c'], pool: new Set(['a']), skip: s, ...o }).length;
  ok('足し忘れ・古い控え・空の理由を見つけられる', t({}) === 0 && t({ released: ['a', 'b', 'c', '新曲'] }) === 1 && t({ pool: new Set(['a', 'b']) }) === 1 && t({ released: ['a', 'b'] }) === 1 && t({ skip: { skip: { b: '' }, waiting: ['c'] } }) >= 1 && t({ skip: { ...s, waiting: ['c', ...Array(WAITING_MAX).fill('c')] } }) === 1); }
ok('公開中の曲とくじの表を読めた', ids.length >= 100 && pool.size >= 20, `公開中 ${ids.length}曲・くじ ${pool.size}曲`);
{ const g = [[['x', '原曲'], ['x_remix', 'remix'], ['x_short', 'short ver.']]], t = (id, ms) => longOnes({ pool: new Set([id]), groups: g, msOf: () => ms }).length;
  ok('short がある曲の原曲と、4分を超える曲を見つけられる(short・remix・4分ちょうどは通す)', t('x', 100000) === 1 && t('x_short', 100000) === 0 && t('x_remix', 100000) === 0 && t('y', 240000) === 0 && t('y', 240001) === 1); }
const long = longOnes({ pool, groups: rs.G, msOf: (id) => rs.M[id] || 0 });
ok('くじは、short ver. がある曲は short だけ・無い曲は4分まで(r1226-388)', !long.length && ids.every((id) => rs.M[id] > 0), long.length ? `\n  ${long.join('\n  ')}\n` : `くじ ${pool.size}曲`);
ok('くじから外した原曲は、敵ごと・話ごとに決まっている曲として流せる', ctx.own.length > 0 && ctx.own.every((id) => ctx.ready.includes(id) && !pool.has(id)), `${ctx.own.length}曲`);
const bad = judge({ released: ids, pool, skip });
ok('公開中の曲は、くじに有るか、外す理由が書いてある', !bad.length, bad.length ? `\n  ${bad.join('\n  ')}\n` : `くじ ${ids.filter((id) => pool.has(id)).length}・外す ${Object.keys(skip.skip).length}・返事待ち ${skip.waiting.length}`);
let same = true; try { execFileSync(process.execPath, [path.join(__dirname, 'beat-quest-song-beats-build.js'), '--check'], { stdio: 'pipe' }); } catch (_) { same = false; }
ok('曲の表は、解析と mp3 から作った物と同じ', same, same ? '' : 'node tools/mode/beat-quest-song-beats-build.js で作り直す');
console.log(ng ? `\nNG ${ng}件` : '\nすべて OK'); process.exit(ng ? 1 : 0);
