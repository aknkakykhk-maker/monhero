#!/usr/bin/env node
// ビートクエストの戦いの音(39-beat-quest-fx-se.jsx)の表を見張る: 鳴らす音のファイルが全部ある・当たりの種類に抜けが無い・当たりの前後の時刻・
// 使わない音が残っていない・出どころ(CC0)の控えがある・公開の印が切の間は事前ダウンロードに載らない。
//   node tools/mode/beat-quest-fx-se-check.js
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.resolve(__dirname, '..', '..'), P = path.join(ROOT, 'monster-hero');
const read = (f) => fs.readFileSync(path.join(P, 'src/parts', f), 'utf8');
let ng = 0; const ok = (n, v, more = '') => { console.log(`${v ? 'OK' : 'NG'}: ${n}${v ? '' : ' — ' + more}`); if (!v) ng++; };
const src = read('39-beat-quest-fx-se.jsx') + '\n' + read('39-beat-quest-hit-se.jsx'), X = vm.runInNewContext(`${src}\n;({ BEAT_QUEST_SE, beatQuestSeFile, beatQuestSeHit, beatQuestFxSe, beatQuestBoutSeList, BEAT_QUEST_HIT_SE, BEAT_QUEST_HIT_ROWS, beatQuestHitSeOf, beatQuestHitSeFiles, beatQuestHitSeList })`, { Math, Object, Set, Map, Number, String });
const imp = read('24-battle-fx-boost-impact.jsx'), W = vm.runInNewContext(`(${imp.match(/const BATTLE_FX_BOOST_WHAT = Object\.freeze\((\{[\s\S]*?\n\})\);/)[1]})`);
const kinds = new Set([...W.words.map((w) => w[1]).filter(Boolean), ...Object.values(W.act).map((a) => a[0])]), E = X.BEAT_QUEST_SE.elem;
const miss = [...kinds].filter((k) => X.BEAT_QUEST_SE.kind[k] == null && !E[k]);
ok(`技の演出の当たり ${kinds.size}種類に、全部音がある`, kinds.size > 20 && !miss.length, miss.join());
const used = new Set([X.beatQuestSeFile('boss-rise'), X.beatQuestSeFile('boss-slam')]), late = [], many = [], bits = Object.keys(X.BEAT_QUEST_SE.bits);
for (const k of kinds) for (const lv of [0, 1, 2, 3]) for (const n of [1, 2]) for (const [ally, all, crit, ko] of [[true, false, false, false], [true, false, true, true], [false, true, false, false]]) {
  const r = X.beatQuestFxSe({ heard: [[100, 'audio/a.mp3', 1], [600, 'audio/b.mp3', 1]], what: { k, bits: [bits[(lv + n) % bits.length]] }, lv, ally, all, crit, ko, hit: 600, boom: 1070, hits: [0, 120], n });
  r.list.forEach(([, s]) => used.add(s)); if (r.pre.length !== 1 || !r.list.some(([t]) => t === 600) || (lv === 3) !== (r.hush === 530)) late.push(k + lv); if (r.list.length > 13) many.push(`${k}${r.list.length}`);
}
for (const t of [0, 1, 2, 3]) { const L = X.beatQuestBoutSeList({ hit: 800, multi: [0, 300] }, t, { ko: true, crit: true }); L.forEach(([, s]) => used.add(s)); if (L.length > 8 || !(L[0][0] < 800 && L[1][0] >= 800 && L[1][0] < 840)) late.push(`舞台${t}`); }
bits.forEach((b) => used.add(X.beatQuestSeFile(`bit-${X.BEAT_QUEST_SE.bits[b]}`)));
// 種類ごとの当たりの音: 表の種類に全部音がある・いちばん強い1発が1つだけ・当たりの瞬間に鳴る・守れた合図は技の音より後ろで小さい
const H = X.BEAT_QUEST_HIT_SE, hitBad = [], kindUsed = new Set(); for (const w of X.BEAT_QUEST_HIT_ROWS.values()) { if ([w.a, w.b, w.z].some((k) => k && !H.kind[k]) || !(w.w >= 1 && w.w <= 4)) { hitBad.push(w.id); continue; } [w.a, w.b, w.z].forEach((k) => k && kindUsed.add(k)); X.beatQuestHitSeFiles(w, true).forEach((s) => used.add(s));
  for (const multi of [[0], [0, 138, 300], [0, 40, 80, 120, 600]]) for (const g of [null, 0, 1, 2]) { const L = X.beatQuestHitSeList({ hit: 800, multi }, w, g), tech = L.filter(([, s]) => /-h-/.test(s)), orb = L.filter(([, s]) => /-g-/.test(s)), most = Math.max(...tech.map((x) => x[2])); if (!tech.some(([t]) => t - 800 < 70) || tech.some(([t]) => !multi.includes(t - 800)) || tech.length > 7 || (g === 1 || g === 2 ? !orb.length : orb.length) || orb.some(([t, , db]) => multi.includes(t - 800) || db - 4 >= most)) hitBad.push(`${w.id} ${multi.length}発 守り${g}`); } }
ok(`種類ごとの当たりの音(${X.BEAT_QUEST_HIT_ROWS.size}行・${kindUsed.size}種類)`, X.BEAT_QUEST_HIT_ROWS.size > 150 && kindUsed.size === Object.keys(H.kind).length && !hitBad.length, hitBad.slice(0, 5).join());
// お話で1回だけ鳴る音(39-beat-quest-story-sound.jsx の表)。表に名前がある物だけを、使う音に数える
{ const t = /const BEAT_QUEST_CUE_SE = (Object\.freeze\(\{[\s\S]*?\n\}\));/.exec(fs.readFileSync(path.join(P, 'src/parts/39-beat-quest-story-sound.jsx'), 'utf8')), cue = t ? Object.values(Function(`return ${t[1]}`)()).flat().map((x) => `audio/${x[0]}.mp3`) : []; ok('お話の1回の音の表を読めている', cue.length > 8); cue.filter((f) => /se-bq-s-/.test(f)).forEach((f) => used.add(f)); }
// 題の画面と旅の絵の音(39-beat-quest-title.jsx)。部品の中で名前が決めてあり、鳴らしている物だけを、使う音に数える
{ const s = read('39-beat-quest-title.jsx'), own = [...s.matchAll(/(BQ_\w+_SE) = '(audio\/se-bq-[^']+)'/g)].filter(([, k]) => new RegExp(`sound\\(${k},`).test(s)); ok('題の画面の音の名前を読めている', own.length === 2, `${own.length}本`); own.forEach(([, , f]) => used.add(f)); }
const none = [...used].filter((s) => !fs.existsSync(path.join(P, s))), have = fs.readdirSync(path.join(P, 'audio')).filter((f) => f.startsWith('se-bq-')).map((f) => `audio/${f}`);
ok(`鳴らす音 ${used.size}本のファイルが全部ある`, !none.length, none.join());
ok('使わない音が残っていない', have.every((f) => used.has(f)), have.filter((f) => !used.has(f)).join());
ok('当たりの瞬間に鳴る・当たる前の音だけを残す・見せ場は70ms前に静まる', !late.length, late.slice(0, 5).join());
ok('1手に予約する音は13本まで', !many.length, many.slice(0, 5).join());
// 音が間に合わない時: 代わりの音は、すぐ出せるなら鳴る。代わりまで届いていなければ、後から届いても鳴らさない(2026-12-28 遅い回線で、当たりの音が3秒あとに鳴った)
{ let t = 0; const timers = [], calls = [], Audio_ = { fgPlaySeFile: (u, o) => { calls.push([u, o]); return Promise.resolve(null); } }, now = vm.runInNewContext(`${src}\n;beatQuestSeNow`, { Math, Object, Set, Map, Number, String, Promise, performance: { now: () => t }, setTimeout: (f, ms) => timers.push([ms, f]), Audio_ }); now('audio/se-bq-h-body-l.mp3', { db: -3 }, {}); t = 60; timers.forEach(([, f]) => f());
  const hear = (c) => !c[1].wanted || c[1].wanted(), soon = calls[1] && hear(calls[1]); t = 3000; ok('間に合わない時の代わりの音は、すぐ出せる時だけ鳴る(後から届いた音は、元の音も代わりも鳴らさない)', calls.length === 2 && calls[1][0] === 'audio/se-bq-k-strike-1.mp3' && soon && !calls.some(hear), `すぐ ${!!soon}・3秒あとに鳴る ${calls.filter(hear).map((c) => c[0]).join()}`); }
// 大技の構えの溜めの音: すぐ届けば鳴り、数秒あとに届いた時は鳴らさない。同じ番には1回だけ
{ let t = 0; const calls = [], look = fs.readFileSync(path.join(P, 'src/parts/39-beat-quest-foe-look.jsx'), 'utf8'), a = look.indexOf('const BEAT_QUEST_BRACE_SE = '), b = look.indexOf('\n', look.indexOf('const useBeatQuestBraceSe = ')), Audio_ = { fgPlaySeFile: (u, o) => { calls.push([u, o]); return Promise.resolve(null); } };
  const use = vm.runInNewContext(`${src}\n${look.slice(a, b)}\n;useBeatQuestBraceSe`, { Math, Object, Set, Map, Number, String, Promise, performance: { now: () => t }, setTimeout: () => 0, Audio_, React: { useEffect: (f) => f() } }); use(false, 'a'); use(true, 'a'); use(true, 'a');
  const w = calls[0] && calls[0][1].wanted, soon = !!w && w(); t = 3000; ok('大技の構えの音は、番に1回だけ。遅れて届いた時は鳴らさない', calls.length === 1 && soon && !w(), `${calls.length}回・すぐ ${soon}・3秒あと ${!!w && w()}`); }
const J = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/art-sources/battle-se/beatquest', f), 'utf8')), S = { ...J('layers-sources.json'), ...J('sources.json'), ...J('hit-sources.json') };
const bad = have.map((f) => f.slice('audio/se-bq-'.length, -4)).filter((n) => S[n] && [].concat(S[n]).some((x) => x && x.license && x.license !== 'CC0'));
ok('録音の出どころは CC0 だけ', Object.keys(S).length > 20 && !bad.length, bad.join());
const { buildManifest } = require('../build-asset-manifest.js'), L = (v) => Object.keys(buildManifest({ beatQuest: v }).manifest.files).filter((f) => /se-bq-/.test(f)).length;
ok('公開の印が切の間は事前ダウンロードに載らず、入で全部載る', L(false) === 0 && L(true) === have.length, `${L(false)} / ${L(true)}`);
console.log(ng ? `\n${ng}件のNGがあります` : '\nすべてOK'); process.exit(ng ? 1 : 0);
