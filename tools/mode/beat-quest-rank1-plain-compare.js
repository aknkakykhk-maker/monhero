#!/usr/bin/env node
// 技ランク1の速さの演出を外した直しを、直す前(git の版)と直した後(作業ツリー)で同じ譜面を作らせて突き合わせる(ぽっけの検収 bq-rank1-48-independent)。
//   node tools/mode/beat-quest-rank1-plain-compare.js [--base <直す前の版>]
//   既定の直す前は #10248 が入る前の main(4b827a9e の親)。12/19 窓口: 今週のボスは今のまま(物語・修行のランク1だけ素直に)
// 見ること:
//   ① 第1話のランク1(144例): 直した後は fx も描画用の速さの表(scrollChanges・scrollGroups)も空。直す前は全部にあった
//   ② ランク3 × 段1 と今週のボス(ランク1も含む全部): fx も速さの表も直す前と同じ(巻き込まない)
//   ③ どの譜面もノーツ(時刻・レーン・同時押し・長押しの終わり・種類)は直す前と同じ
//   ④ 判定・点・ダメージ: 39-beat-quest-turn.jsx で中身が変わった定義は beatQuestTechChart だけ(成績・効き目・ダメージの式は同じ文字)
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const BASE = argOf('--base', '4b827a9e408e2f8b79ce48ee0fe985ba7efd8085^');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const FILE = 'monster-hero/src/parts/39-beat-quest-turn.jsx';
const oldSrc = execFileSync('git', ['show', `${BASE}:${FILE}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const newSrc = read(FILE);
let ng = 0;
const ok = (name, cond, note = '') => { if (!cond) ng++; console.log(`${cond ? 'OK' : 'NG'}: ${name}${note ? ` — ${note}` : ''}`); };
// 直す前・直した後の本体を、それぞれ別の箱で読む(曲の表と速さの口 rhythmScrollFxChart は rhythm-mode.js)
const box = (src) => {
  const ctx = { Math, Object, Array, JSON, String, Number, Set, Map, Date, Infinity, NaN, console, RHYTHM_LANE_COUNT: 6, ALL_PLAYER_MONSTERS: {} };
  vm.createContext(ctx);
  const expBase = read('monster-hero/src/parts/39-beat-quest.jsx').match(/^const beatQuestAdventureBaseExp = [^\n]+;/m)[0];
  vm.runInContext(`${read('monster-hero/data/rhythm-mode.js')}\n${read('monster-hero/data/assistant-masmon-techs.js')}\n${expBase}\n${src}\nthis.X={C:beatQuestTechChart,W:beatQuestWithFx,R:beatQuestTechRank,BOSSES:BEAT_QUEST_TURN_BOSSES};`, ctx);
  return ctx.X;
};
const A = box(oldSrc), B = box(newSrc);
const notesOf = (c) => JSON.stringify(c.notes.map((n) => [n.type, n.timeMs, n.lane, n.subLane, n.subLaneWidth, n.endTimeMs || 0, n.skyHeight || 0, n.dir || '', JSON.stringify(n.path || null)]));
const scrollOf = (c) => { const w = c; return { ch: Array.isArray(w.scrollChanges) ? w.scrollChanges.length : 0, gr: Array.isArray(w.scrollGroups) ? w.scrollGroups.length : 0, sig: JSON.stringify([w.scrollChanges || null, w.scrollGroups || null]) }; };
const pair = (t, songId, tier, foe, plain = false) => { const a = A.C(t, songId, tier, foe), b = B.C(t, songId, tier, foe, plain); return { a, b, wa: A.W(a), wb: B.W(b) }; };

// ① 第1話のランク1(ぽっけと同じ144例: 相棒候補4体 Lv.1・武器なし × 乱数3種 × 第1話の3戦 × 段1・2)
const { Q, prepare } = require('./beat-quest-measure.js');
const boss = Q.beatQuestStoryBossOf(1);
const ep1 = [];
for (const sp of ['Mocchi', 'Tiger', 'Suezo', 'Pixie']) {
  const { party, equip } = prepare({ field: [sp], lv: 1, noWeapon: true });
  for (const seed of [1, 2, 3]) for (const scene of Q.beatQuestRunPlan({ party, boss, seed })) {
    const s = Q.beatQuestTurnStart({ party, boss: scene, tier: 1, equip, progression: true }); const m = s.members[0];
    for (const id of m.techs) { const t = Q.beatQuestTechById(m.sp, id, m); if (t && Q.beatQuestTechRank(t) <= 1) for (const tier of [1, 2]) ep1.push({ t: JSON.parse(JSON.stringify(t)), songId: scene.songId, tier, foe: false }); }
  }
}
let oldFx = 0, newFx = 0, oldScroll = 0, newScroll = 0, notesDiff1 = 0;
for (const c of ep1) {
  const { a, b, wa, wb } = pair(c.t, c.songId, c.tier, c.foe, true); // 物語の戦い
  if (a.fx.length) oldFx++; if (b.fx.length) newFx++;
  const sa = scrollOf(wa), sb = scrollOf(wb); if (sa.ch || sa.gr) oldScroll++; if (sb.ch || sb.gr) newScroll++;
  if (notesOf(a) !== notesOf(b) || notesOf(wa) !== notesOf(wb)) notesDiff1++;
}
ok('① 第1話のランク1は直す前は全部に速さの演出があった', ep1.length === 144 && oldFx === 144, `${oldFx}/${ep1.length}`);
ok('① 直した後は fx が空', newFx === 0, `${newFx}/${ep1.length}`);
ok('① 直した後は描画用の速さの表(scrollChanges・scrollGroups)にも変速が残らない(直す前はあった)', oldScroll === ep1.length && newScroll === 0, `直す前 ${oldScroll} → 直した後 ${newScroll} / ${ep1.length}`);

// ② ランク3 × 段1(味方)と今週のボス(ランク2から上・味方と敵・段1〜3)は直す前と同じ
const techs = Object.values(vm.runInNewContext(`${read('monster-hero/data/assistant-masmon-techs.js')}\nASSISTANT_MASMON_TECHS`, {}).species).flat();
const rank3 = techs.filter((t) => B.R(t) === 3);
let r3Same = 0, r3Fx = 0, notesDiff2 = 0;
for (const t of rank3) {
  const { a, b, wa, wb } = pair(t, 'sheriruth', 1, false);
  if (JSON.stringify(a.fx) === JSON.stringify(b.fx) && scrollOf(wa).sig === scrollOf(wb).sig) r3Same++;
  if (b.fx.length) r3Fx++;
  if (notesOf(a) !== notesOf(b)) notesDiff2++;
}
ok('② ランク3 × 段1 の演出(fx と速さの表)は直す前と同じ', rank3.length > 0 && r3Same === rank3.length, `${r3Same}/${rank3.length}(演出あり ${r3Fx})`);
const weekly = []; for (const bs of B.BOSSES) for (const t of techs) for (const tier of [1, 2, 3]) for (const foe of [false, true]) weekly.push({ t, songId: bs.songId, tier, foe });
let wSame = 0, wFx = 0, notesDiff3 = 0;
for (const c of weekly) {
  const { a, b, wa, wb } = pair(c.t, c.songId, c.tier, c.foe);
  if (JSON.stringify(a.fx) === JSON.stringify(b.fx) && scrollOf(wa).sig === scrollOf(wb).sig) wSame++;
  if (b.fx.length) wFx++;
  if (notesOf(a) !== notesOf(b)) notesDiff3++;
}
ok('② 今週のボス(ランク1も含む全部・味方と敵・段1〜3)の演出は直す前と同じ', weekly.length > 0 && wSame === weekly.length, `${wSame}/${weekly.length}(演出あり ${wFx})`);

// ③ ノーツ(時刻・レーン・同時押し・長押しの終わり・種類・空中・フリックの向き・帯の道)は直す前と同じ
ok('③ どの譜面もノーツは直す前と同じ', notesDiff1 + notesDiff2 + notesDiff3 === 0, `第1話 ${notesDiff1} / ランク3 ${notesDiff2} / 週ボス ${notesDiff3}`);

// ④ 定義ごとに文字を比べる(変わったのは beatQuestTechChart だけ)
const defs = (src) => { const m = new Map(); const re = /^const ([A-Za-z_$][\w$]*) = /gm; const idx = []; let x; while ((x = re.exec(src))) idx.push([x[1], x.index]); idx.forEach(([n, i], k) => m.set(n, src.slice(i, k + 1 < idx.length ? idx[k + 1][1] : src.length).replace(/^\s*\/\/[^\n]*\n/gm, ''))); return m; };
// ④ は今の main(この直しの1つ前)と比べる(①〜③の直す前は #10248 の前なので、その後に入った別の変更まで数えてしまう)
const mainSrc = execFileSync('git', ['show', `${argOf('--main', 'origin/main')}:${FILE}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const da = defs(mainSrc), db = defs(newSrc);
const changed = [...new Set([...da.keys(), ...db.keys()])].filter((n) => da.get(n) !== db.get(n));
ok('④ 今の main から中身が変わった定義は技の譜面の2つ(beatQuestTechChart・beatQuestTechSong)だけ(判定・成績・効き目・ダメージ・点の式は同じ)', changed.length > 0 && changed.every((n) => ['beatQuestTechChart', 'beatQuestTechSong'].includes(n)), changed.join(', '));
console.log(ng ? `\n${ng}件 NG` : '\nすべてOK');
process.exit(ng ? 1 : 0);
