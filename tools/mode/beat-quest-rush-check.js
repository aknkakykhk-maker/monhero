#!/usr/bin/env node
// ビートラッシュの計算(39-beat-quest-rush.jsx)を確かめる。保存・通信なし。
//   node tools/mode/beat-quest-rush-check.js
// 守る事: 2分の曲なら演奏60%でもボスに会える / 上手いほど多く倒せる / 全部ミスなら0体 / 曲の終わりの受け渡しは1回だけ / 演奏中の計算が軽い
'use strict';
const assert = require('node:assert/strict'), { Q, setup } = require('./beat-quest-arm-balance');
const T = Q.BEAT_QUEST_RUSH, eq = (a, b, m) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b, m);
const team = (no, lv, plus, rarity = 'N', dup = 0, tier = 1) => { const s = setup(no, false); let exp = 0; for (let l = 1; l < lv; l++) exp += Q.beatQuestExpToNext(l); s.party.members.forEach((m) => { m.exp = exp; });
  s.equip.arms = Q.beatQuestNormalizeArms({ items: s.equip.arms.items.map((w) => ({ ...w, plus, rarity, dup, tier })) }); return s; };
const powerOf = (no, s) => Q.beatQuestRushPower({ no, party: s.party, equip: s.equip, boss: Q.beatQuestStoryBossOf(no) });
const song = (no, power, sec, rate, notes = Math.round(sec * 5)) => { const R = Q.beatQuestRushStart({ no, seed: 9, power, notes, sec }), ev = []; let acc = 0; for (let i = 0; i < notes; i++) { acc += rate; const hit = acc >= 1 - 1e-9; if (hit) acc -= 1; const e = Q.beatQuestRushTap(R, hit ? 1 : 0); if (e) ev.push(e); } const met = ev.some((e) => e.boss || e.ko.includes('boss')); return { R, ev, met, end: Q.beatQuestRushEnd(R) }; };

const rows = [[10, 10, 5], [10, 15, 10, 'U', 3], [10, 18, 10, 'R', 5, 2], [4, 10, 5], [4, 15, 10, 'U', 3]];
let slow = 0;
for (const [no, ...t] of rows) {
  const s = team(no, ...t), t0 = Date.now(), p = powerOf(no, s); slow = Math.max(slow, Date.now() - t0);
  eq(powerOf(no, s), JSON.parse(JSON.stringify(p)), '同じ隊なら同じ数');
  for (let i = 1; i < p.hits.length; i++) assert(p.hits[i] >= p.hits[i - 1] && Number.isFinite(p.hits[i]), '上手いほど弱くならない');
  const k = [0, 0.6, 0.8, 0.95].map((r) => song(no, p, 120, r));
  console.log(`第${no}話 Lv${t[0]}+${t[1]}: 2分 60% ${k[1].end.kills.length}体 / 80% ${k[2].end.kills.length}体 / 95% ${k[3].end.kills.length}体`);
  assert.equal(k[0].end.kills.length, 0, '全部ミスなら0体');
  assert(k[1].met, `第${no}話 ${t}: 2分・60%でボスに会える`);
  assert(k[1].end.kills.length <= k[2].end.kills.length && k[2].end.kills.length < k[3].end.kills.length, '上手いほど多い');
}
// 曲の長さで、時間あたりが大きく変わらない(曲の間25秒)
{ const p = powerOf(10, team(10, 15, 10, 'U', 3)), h = [90, 120, 150, 180, 240].map((s) => song(10, p, s, 0.8).end.kills.length / (s + 25)); console.log('長さごとの1時間あたり', h.map((x) => (x * 3600).toFixed(0)).join(' / ')); assert(Math.min(...h) / Math.max(...h) > 0.7, '長さの差は3割まで'); }
const flat = { hp: 100, hits: Q.BEAT_QUEST_RUSH_RATES.map((r) => r * 100) };
// 譜面の細かさ(簡単・難しい)で、同じ成績なら倒す数が変わらない
{ const a = song(1, flat, 120, 1, 150).end.kills.length, b = song(1, flat, 120, 1, 1500).end.kills.length; assert(Math.abs(a - b) <= 1, `叩く数で有利不利が出ない ${a} ${b}`); }
// 6体ごとにボス・並びは手下5とボス1
{ const { end } = song(1, flat, 240, 1); end.kills.forEach((k, i) => assert.equal(k, (i + 1) % T.bossEvery ? 'minion' : 'boss')); assert(end.kills.length > 6); assert.equal(end.rate, 1); }
// 終わりの受け渡しは1回だけ・渡した物を後から変えられない
{ const { R, end } = song(1, flat, 60, 0.8); assert.equal(Q.beatQuestRushEnd(R), null); const n = R.kills.length; end.kills.push('boss'); assert.equal(R.kills.length, n); eq(Object.keys(end).sort(), ['diff', 'kills', 'loot', 'no', 'rate', 'seed']); }
// 難しい曲ほど落ちる量だけ増え、倒す数は変わらない。知らない難易度は1倍
{ const by = (diff) => { const R = Q.beatQuestRushStart({ no: 1, diff, seed: 1, power: flat, notes: 600, sec: 120 }); for (let i = 0; i < 600; i++) Q.beatQuestRushTap(R, i % 5 ? 1 : 0); return Q.beatQuestRushEnd(R); }, ids = ['EASY', 'NORMAL', 'HARD', 'EXPERT', 'MASTER', 'HELL', 'SINGULARITY'], l = ids.map(by);
  l.forEach((x, i) => { assert.equal(x.kills.length, l[0].kills.length); if (i) assert(x.loot > l[i - 1].loot, ids[i]); }); assert.equal(l[2].loot, T.loot, 'HARD が1倍'); assert.equal(by('x').loot, T.loot); assert.equal(by('constructor').loot, T.loot); }
// 変な値・叩く数が多すぎる/足りない時も止まらない
{ const R = Q.beatQuestRushStart({ no: 1, seed: -1, power: flat, notes: 3, sec: 0 }); for (const w of [NaN, 9, -5, undefined, 1, 1]) Q.beatQuestRushTap(R, w); const e = Q.beatQuestRushEnd(R); assert(Number.isFinite(e.rate) && e.rate <= 1 && R.n === 3); assert(Q.beatQuestRushEnd(Q.beatQuestRushStart({ no: 1, seed: 1, power: flat, notes: 0, sec: 60 }))); assert.equal(Q.beatQuestRushEnd(null), null); }
// 目盛りは0から増えて、攻撃で0へ戻る
{ const R = Q.beatQuestRushStart({ no: 1, seed: 1, power: flat, notes: 200, sec: 40 }); let last = 0; for (let i = 0; i < 200; i++) { const e = Q.beatQuestRushTap(R, 1), c = Q.beatQuestRushCells(R); assert(c >= 0 && c <= T.cells); assert(e ? c === 0 : c >= last); last = c; } }
// リスタート: 途中でやめて頭から叩いても、初めから叩いた時と同じ結果になる。受け取った後は戻らない
{ const play = (cut) => { const R = Q.beatQuestRushStart({ no: 1, seed: 1, power: flat, notes: 600, sec: 120 }); for (const n of cut) { for (let i = 0; i < n; i++) Q.beatQuestRushTap(R, 1); assert.equal(Q.beatQuestRushReset(R), R); } for (let i = 0; i < 600; i++) Q.beatQuestRushTap(R, i % 5 ? 1 : 0); return { R, end: Q.beatQuestRushEnd(R) }; };
  const a = play([]); for (const cut of [[50], [599], [600], [120, 300, 7]]) { const b = play(cut); eq(b.end, JSON.parse(JSON.stringify(a.end)), `リスタート ${cut}`); assert.equal(b.R.dealt, a.R.dealt); } Q.beatQuestRushReset(a.R); assert.equal(a.R.n, 600); }
// 演奏の頭(初めて・リスタート)で、ターン制の数え・右上の数字・敵のライフの帯も戻す
{ const fs = require('fs'), path = require('path'), vm = require('vm'), part = (f) => fs.readFileSync(path.join(__dirname, '../../monster-hero/src/parts', f), 'utf8'), battle = part('39-beat-quest-battle.jsx'), run = part('30-rhythm-play.jsx');
  const begin = run.slice(run.indexOf('const beginRunSteps=async'), run.indexOf('const restart=()=>')); assert(/disposeRun\(\);[\s\S]*hudRef\.current\.set\(rhythmHudInitial\(\)\);[\s\S]*if\([^;]*quest\.turn[^;]*\)beatQuestPlayRestart\(dungeon\.quest\);[\s\S]*startRhythmTrack\(/.test(begin), 'beginRun の頭で戻す'); assert(/const restart=\(\)=>\{[^}]*beginRun\(/.test(run), 'リスタートは beginRun を通る');
  const x = vm.runInNewContext(`const BEAT_QUEST_RATE_W = { MARVELOUS: 1, MISS: 0 }, BEAT_QUEST_RATE_W_SURE = BEAT_QUEST_RATE_W, BEAT_QUEST_RUSH_VIEW = { reset: () => { seen.push('rush'); } }, beatQuestRushReset = (R) => { R.n = 0; }, seen = [];${battle.slice(battle.indexOf('const BEAT_QUEST_TURN_LIVE ='), battle.indexOf('// 1ターンの演奏の分け方'))};({ L: BEAT_QUEST_TURN_LIVE, restart: beatQuestPlayRestart, judge: beatQuestTurnOnJudge, seen })`);
  const q = { turn: true, unit: 10 }; x.restart(q); x.L.logAt = 3; x.judge(q, 'MARVELOUS'); x.judge(q, 'MISS'); assert.equal(x.L.dealt, 10); x.L.reset = () => { x.seen.push(x.L.dealt); }; x.restart(q); eq([x.L.n, x.L.w, x.L.dealt, x.L.logAt, x.L.unit], [0, 0, 0, 3, 10]); const r = { turn: true, rush: { n: 9 } }; x.restart(r); assert.equal(r.rush.n, 0); eq(x.seen, [0, 'rush']); x.restart(null); x.restart({ turn: false }); }
// 演奏中の重さ: 1回の叩きは足し算だけ
{ const R = Q.beatQuestRushStart({ no: 1, seed: 1, power: flat, notes: 1e5, sec: 1e4 }), t0 = process.hrtime.bigint(); for (let i = 0; i < 1e5; i++) Q.beatQuestRushTap(R, 1); const us = Number(process.hrtime.bigint() - t0) / 1e8; console.log(`1回の叩き ${us.toFixed(2)}マイクロ秒・曲の前の計算 最長 ${slow}ms`); assert(us < 50); }
console.log('OK: ビートラッシュの計算');
