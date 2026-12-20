#!/usr/bin/env node
// ダンジョンの階の数・3曲から選ぶ・途中セーブ(2026-12-17 社長の直し 5〜9)を確かめる。
//   node tools/mode/rhythm-dungeon-floors-check.js
// 見ること: 週の区切りから 初級3・中級3・上級5・HELL5(ボスは最後の階)・無限回廊は今のまま、各階の3曲(同じ回で同じ曲を続けて出さない)、
// 続きから(保存の形・壊れていたら出さない)、4時の切れ目(帰還したことにして拾った物を持ち帰る)、二重に持ち帰らない印、
// 自己ベストは新しいキー(前のキーは消さず上書きせず読まない)、ランキングの送り方と表は変えないこと。
// 保存の窓口(80-screen-rhythm-dungeon.jsx の RHYTHM_DUNGEON_STORE)は、その部分だけを取り出して、メモリの保存で動かす。
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let ng = 0;
const ok = (name, cond, note = '') => { if (!cond) ng++; console.log(`${cond ? 'OK' : 'NG'} ${name}${note ? ` (${note})` : ''}`); };

const src = read('monster-hero/src/parts/39-rhythm-dungeon.jsx');
const screen = read('monster-hero/src/parts/80-screen-rhythm-dungeon.jsx');
const ls = { mh_rhythm_hell_preview_proto: '1' };
const disk = {}; // storeGet / storeSet の行き先(メモリ)
const writes = [];
const ctx = {
  localStorage: { getItem: (k) => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = String(v); }, removeItem: (k) => { delete ls[k]; } },
  Math, Date, Number, JSON, Object, Array, Set, String, Promise, console,
  // __failRead … 読み込みが投げる形(端末の保存が読めない)を作る(ミハリの添え書き a)
  storeGet: (k, d) => { if (ctx.__failRead) throw new Error('読めない'); return (async () => (k in disk ? JSON.parse(disk[k]) : d))(); },
  storeSet: async (k, v) => { writes.push(k); disk[k] = JSON.stringify(v); return true; },
  __day: 'd1',
};
ctx.rhythmBuddyDayKey = () => ctx.__day;
vm.createContext(ctx);
vm.runInContext(`${read('monster-hero/data/rhythm-mode.js')}\nthis.__songs=RHYTHM_SONGS;this.__ids=RHYTHM_DEMO_SONG_IDS;`, ctx);
vm.runInContext(src, ctx);
const cut = (text, head, tail) => { const i = text.indexOf(head); const j = text.indexOf(tail, i); return i >= 0 && j > i ? text.slice(i, j + tail.length) : ''; };
const storeSrc = cut(screen, 'const RHYTHM_DUNGEON_STORE = (() => {', '\n})();');
const closeSrc = cut(screen, 'const rhythmDungeonCloseRun = (st, run0) => {', '\n};');
ok('保存の窓口と潜りを片付ける関数を取り出せる', !!storeSrc && !!closeSrc);
vm.runInContext(`${closeSrc}\n${storeSrc}\nthis.STORE=RHYTHM_DUNGEON_STORE;this.close=rhythmDungeonCloseRun;`, ctx);
const g = (name) => vm.runInContext(name, ctx);
const songs = ctx.__songs; const ids = ctx.__ids;
const allOpen = () => true;

// ===== 5・6: 階の数とボス =====
const SHORT_AT = g('RHYTHM_DUNGEON_SHORT_AT');
const before = SHORT_AT - 1; const after = SHORT_AT + 1;
ok('区切りは外した(社長 12/17「アプデ後からでもいい」): 更新が入った時点から新しい形(RHYTHM_DUNGEON_SHORT_AT = 0・1か所の印)', SHORT_AT === 0 && g('rhythmDungeonShortOn')(Date.now()) && (src.match(/RHYTHM_DUNGEON_SHORT_AT = /g) || []).length === 1);
ok('いま始める回は新しい形(中級 total 3)', g('rhythmDungeonNewRun')('middle', Date.now(), 'd').total === 3);
const floorsOf = g('rhythmDungeonFloorsOf');
ok('区切りの前は今の形(初級5・中級10・上級10・HELL10)', ['beginner', 'middle', 'upper', 'hell'].map((id) => floorsOf(id, before)).join() === '5,10,10,10');
ok('区切りから 初級3・中級3・上級5・HELL5', ['beginner', 'middle', 'upper', 'hell'].map((id) => floorsOf(id, after)).join() === '3,3,5,5');
ok('無限回廊は区切りの後も終わりなし(0)', floorsOf('endless', after) === 0 && floorsOf('endless', before) === 0);
const newRun = g('rhythmDungeonNewRun');
ok('区切りの後に始めた回は階の数(total)を持つ・前の回と無限回廊は持たない', newRun('middle', after, 'd').total === 3 && newRun('hell', after, 'd').total === 5 && newRun('middle', before, 'd').total === undefined && newRun('endless', after, 'd').total === undefined);
ok('見る印(区切りの前)で始めた回は新しい形で、preview の印(記録・ランキングに入れない)', newRun('upper', before, 'd', false, true).total === 5 && newRun('upper', before, 'd', false, true).preview === true && newRun('upper', after, 'd', false, true).preview === undefined);
const runBoss = g('rhythmDungeonRunBoss');
const m3 = newRun('middle', after, 'd'); const h5 = newRun('hell', after, 'd');
ok('ボスは各難易度の最後の階(中級 B3・HELL B5)だけ', [1, 2, 3].map((f) => runBoss(m3, f)).join() === 'false,false,true' && [1, 2, 3, 4, 5].map((f) => runBoss(h5, f)).join() === 'false,false,false,false,true');
ok('前の形の回・無限回廊は今のまま5階ごと', runBoss(newRun('middle', before, 'd'), 5) && runBoss(newRun('middle', before, 'd'), 10) && !runBoss(newRun('middle', before, 'd'), 3) && runBoss(newRun('endless', after, 'd'), 5) && runBoss(newRun('endless', after, 'd'), 15) && !runBoss(newRun('endless', after, 'd'), 3));
// 最後の階を越えたら踏破(中級 B3)
const after1 = g('rhythmDungeonAfterFloor');
let r = { ...m3, next: { songId: 'x', owner: 'x', diffId: 'HARD', level: 1 } };
const o1 = after1(r, { score: 1, cleared: true }, 800, r.next);
ok('中級 B1 を越えると B2 へ(踏破ではない)', !o1.state.ended && o1.state.floor === 2 && o1.reward === 40);
const o3 = after1({ ...m3, floor: 3, cleared: 2 }, { score: 1, cleared: true }, 800, null);
ok('中級 B3(ボス)を越えると踏破・ボスのごほうび', o3.state.ended && o3.state.conquered === true && o3.reward === 100);
const oe = after1({ ...newRun('endless', after, 'd'), floor: 3 }, { score: 1, cleared: true }, 800, null);
ok('無限回廊は B3 で終わらない', !oe.state.ended && oe.state.floor === 4);
ok('1日の回数は変えない(各3回・無限1回)', ['beginner', 'middle', 'upper', 'hell'].every((id) => g('RHYTHM_DUNGEON_COURSES')[id].perDay === 3) && g('RHYTHM_DUNGEON_COURSES').endless.perDay === 1);
ok('上級は新しい形の回だけ MASTER だけ(表示「MASTER だけ」は区切りのあと・開く条件はそのまま)', g('rhythmDungeonCourseShown')('upper', true).range === 'MASTER だけ' && g('RHYTHM_DUNGEON_COURSES').upper.need === 'MASTER' && [1, 3, 5].every((f) => g('rhythmDungeonFloorDiffs')('upper', f, 5).join() === 'MASTER'));
// ミハリの添え書き b(12/17): 区切りの前(前の形の回・total なし)は今の上級 EXPERT〜MASTER のまま。すぐには効かない
ok('区切りの前の上級(前の形の回)は EXPERT〜MASTER のまま・入口の表示も EXPERT〜MASTER', g('rhythmDungeonFloorDiffs')('upper', 1).join() === 'EXPERT' && g('rhythmDungeonFloorDiffs')('upper', 4).join() === 'EXPERT,MASTER' && g('rhythmDungeonCourseShown')('upper', false).range === 'EXPERT〜MASTER');
ok('区切りの前に始めた上級の回は total を持たない(MASTER だけにならない)・区切りのあとは total 5', !(g('rhythmDungeonNewRun')('upper', before, 'd').total > 0) && g('rhythmDungeonNewRun')('upper', after, 'd').total === 5);
// ミハリの添え書き c(12/17): 片付けを二度しても回数(runs・clears)が増えない
{
  const mb = g('rhythmDungeonMergeBest');
  const done = { ...g('rhythmDungeonNewRun')('middle', after, 'd'), cleared: 3, conquered: true, ended: true, score: 5 };
  const b1 = mb(null, done, after + 1000);
  const b2 = mb(b1, done, after + 2000);
  const b3 = mb(g('rhythmDungeonNormalizeBest')(JSON.parse(JSON.stringify(b1))), done, after + 3000);
  ok('同じ潜りを二度記録へ入れても runs・clears は1回分(保存して読み直した後も)', b1.middle.runs === 1 && b1.middle.clears === 1 && b2.middle.runs === 1 && b2.middle.clears === 1 && b3.middle.runs === 1 && b3.middle.clears === 1);
  const other = { ...done, startedAt: after + 5 };
  const b4 = mb(b1, other, after + 4000);
  ok('別の潜り(始めた時刻が違う)はちゃんと数える', b4.middle.runs === 2 && b4.middle.clears === 2);
}
ok('中級の3階: B1 HARD・B2 混ぜる・B3(ボス) EXPERT', g('rhythmDungeonFloorDiffs')('middle', 1, 3).join() === 'HARD' && g('rhythmDungeonFloorDiffs')('middle', 2, 3).join() === 'HARD,EXPERT' && g('rhythmDungeonFloorDiffs')('middle', 3, 3).join() === 'EXPERT');

// ===== 7: 3曲から選ぶ =====
let seed = 7; const rand = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
const pick3 = g('rhythmDungeonPickChoices');
const args = (run, extra = {}) => ({ songs, pickableIds: ids, courseId: run.course, floor: run.floor, usedOwners: run.used, avoidOwners: run.offered || [], unlocked: allOpen, total: run.total || 0, rand, ...extra });
let bad = ''; let ran = 0;
for (const course of ['beginner', 'middle', 'upper', 'hell']) {
  for (let t = 0; t < 30; t++) {
    let run = newRun(course, after, 'd');
    let prev = [];
    for (let f = 1; f <= run.total; f++) {
      run = { ...run, floor: f };
      const ch = pick3(args(run));
      ran++;
      if (ch.length !== 3) { bad = `${course} B${f} の曲が ${ch.length}つ`; break; }
      if (new Set(ch.map((x) => x.owner)).size !== 3) { bad = `${course} B${f} に同じ曲`; break; }
      if (ch.some((x) => run.used.includes(x.owner))) { bad = `${course} B${f} に演奏した曲`; break; }
      if (ch.some((x) => prev.includes(x.owner))) { bad = `${course} B${f} に前の階の3曲`; break; }
      const want = g('rhythmDungeonFloorDiffs')(course, f, run.total);
      if (!ch.every((x) => want.includes(x.diffId))) { bad = `${course} B${f} の難易度 ${ch.map((x) => x.diffId)}`; break; }
      if (ch.some((x) => !!x.boss !== (f === run.total))) { bad = `${course} B${f} のボスの印`; break; }
      run = g('rhythmDungeonChooseSong')({ ...run, choices: ch }, t % 3);
      if (!run.next || run.next.owner !== ch[t % 3].owner || run.choices !== null || run.offered.length !== 3) { bad = `${course} B${f} 選んだ曲`; break; }
      prev = ch.map((x) => x.owner);
      run = { ...run, next: null };
    }
    if (bad) break;
  }
  if (bad) break;
}
ok('各階3曲・その難易度の範囲から・同じ回で同じ曲を続けて出さない(演奏した曲も前の階の3曲も出ない)', !bad && ran > 0, bad || `${ran} 階`);
const keepRun = { ...newRun('middle', after, 'd'), floor: 2 };
const kp = pick3(args(keepRun)); const keep = kp[0];
const withKeep = pick3(args(keepRun, { keep }));
ok('予知で見えていた曲は3曲のいちばん前', withKeep.length === 3 && withKeep[0].owner === keep.owner && new Set(withKeep.map((x) => x.owner)).size === 3);
const boss3 = pick3(args({ ...newRun('hell', after, 'd'), floor: 5 }));
ok('ボスの階も3曲(ボスの印つき)', boss3.length === 3 && boss3.every((x) => x.boss === true));
const rd = g('rhythmDungeonUseRedraw')({ ...keepRun, boons: ['redraw'], choices: kp });
ok('引き直しは出ている3曲を出し直す(いまの3曲は次に出さない)', rd.choices === null && rd.boons.length === 0 && rd.offered.join() === kp.map((x) => x.owner).join() && pick3(args(rd)).every((x) => !rd.offered.includes(x.owner)));
ok('前の形の回(区切りの前)は今のまま1曲(3曲の画面を出さない)', /if \(rhythmDungeonRunTotal\(s\.run\) > 0\) \{\s*if \(Array\.isArray\(s\.run\.choices\)/.test(screen) && /data-rhythm-dungeon="choose"/.test(screen) && /data-rhythm-dungeon-choose /.test(screen));
ok('呪い・祝福は今のまま(選ぶ画面にもその階の呪いを出す)', /data-rhythm-dungeon="choose"[\s\S]{0,900}data-rhythm-dungeon-curse/.test(screen));

// ===== 8: 途中セーブ・続きから・4時 =====
const norm = g('rhythmDungeonNormalizeRun');
const mid = { ...m3, floor: 2, cleared: 1, used: ['a'], offered: ['b', 'c', 'd'], choices: kp, life: 700, day: 'd1', v2: true, loot: [], gear: {}, doors: [] };
const back = norm(JSON.parse(JSON.stringify(mid)), 'd1');
ok('続きから: 階・体力・その回の曲(出た曲・出ている3曲・前の3曲)・階の数を持ち越す', back && back.floor === 2 && back.life === 700 && back.total === 3 && back.used.join() === 'a' && back.offered.join() === 'b,c,d' && back.choices.length === 3);
ok('続きから: 壊れた形は出さない(null)', [null, 'x', { v: 2 }, { v: 1, course: 'nope' }, { ...mid, ended: true }].every((x) => norm(x, 'd1') === null));
ok('続きから: 階の数が壊れていたら前の形で読む(数を作らない)', norm({ ...mid, total: 99 }, 'd1').total === undefined && norm({ ...mid, total: 'x' }, 'd1').total === undefined);
ok('続きから: 保存のキーは今の mh_rhythm_dungeon_run_v1 のまま(名前・意味は変えない)', /const RHYTHM_DUNGEON_RUN_KEY = 'mh_rhythm_dungeon_run_v1'/.test(src));
ok('続きから: 地図に「続きから」を出す', /data-rhythm-dungeon-resume/.test(screen));
const stale = g('rhythmDungeonStaleRun');
ok('4時: 同じ日の潜りは片付けない', stale(mid, 'd1', after) === null);
const st2 = stale(mid, 'd2', after + 3600e3);
ok('4時: 日が変わった潜りは帰還したことにする(stale の印・力尽きではない)', st2 && st2.ended === true && st2.down === false && st2.stale === true && !st2.crossed);
ok('4時: 週も変わっていたら記録・ランキングに入れない印(crossed)', stale(mid, 'd2', after + 8 * 86400e3).crossed === true);
ok('4時: 壊れていたら片付けない(null)', stale({ v: 1 }, 'd2', after) === null && stale(null, 'd2', after) === null);

// 保存の窓口を動かす(メモリ)
const run = async () => {
  const S = ctx.STORE;
  // 保存の窓口だけに日本時間の時計を渡す。実行日が月曜の朝でも、日替わりと週替わりを両方通す。
  const openAt = async (day, nowMs) => {
    ctx.__day = day;
    ctx.Date = class extends Date { static now() { return nowMs; } };
    await S.load(); await S.update(() => null);
  };
  const tueStart = Date.parse('2026-12-22T03:30:00+09:00');
  const tueOpen = Date.parse('2026-12-22T04:30:00+09:00');
  const item = { uid: 'uone1', base: 'mochi_band', rarity: 'N', affixes: [] };
  const live = { ...m3, startedAt: tueStart, day: 'd1', v2: true, floor: 2, cleared: 1, loot: [item], gear: {}, doors: [], played: 1 };
  disk.mh_rhythm_dungeon_run_v1 = JSON.stringify(live);
  await openAt('d1', tueStart);
  ok('窓口: 同じ日に開き直すと続きから(潜りが残る)', !!S.get().run && S.get().run.floor === 2 && S.get().run.total === 3);
  // 4時をまたいで開き直す
  writes.length = 0;
  await openAt('d2', tueOpen);
  const st = S.get();
  const gearNow = JSON.parse(disk.mh_rhythm_dungeon_gear_v1 || 'null') || st.gear;
  ok('窓口: 4時を越えたら帰還したことにして、拾った物を持ち帰る', st.run === null && st.last && st.last.stale === true && gearNow.items.some((x) => x.uid === 'uone1'));
  const iHome = writes.indexOf('mh_rhythm_dungeon_home_v1'); const iRun = writes.lastIndexOf('mh_rhythm_dungeon_run_v1'); const iGear = writes.indexOf('mh_rhythm_dungeon_gear_v1');
  ok('窓口: 書く順は 拾った物 → 持ち帰りの印 → 潜りを消す', iGear >= 0 && iHome > iGear && iRun > iHome, writes.join(' '));
  ok('窓口: 新しい形の回の自己ベストは新しいキー(前の mh_rhythm_dungeon_best_v1 には書かない)', writes.includes('mh_rhythm_dungeon_best_short_v1') && !writes.includes('mh_rhythm_dungeon_best_v1'));
  const firstRuns = JSON.parse(disk.mh_rhythm_dungeon_best_short_v1).middle.runs;
  ok('窓口: 火曜4時をまたいだ中級は1回と数える', firstRuns === 1);
  // 消す前に止まった(潜りが残ったまま)場合: 持ち帰りの印があれば二重に持ち帰らない
  disk.mh_rhythm_dungeon_run_v1 = JSON.stringify(live);
  const gearBefore = disk.mh_rhythm_dungeon_gear_v1;
  // 拾った物を一度分解した(持ち物から消えた)形にしても、印で止める
  disk.mh_rhythm_dungeon_gear_v1 = JSON.stringify({ items: [], shards: 0 });
  writes.length = 0;
  await S.load(); await S.update(() => null);
  const gearAfter = JSON.parse(disk.mh_rhythm_dungeon_gear_v1);
  ok('窓口: 二重に持ち帰らない(持ち帰りの印がある潜りは、続きからも出さず持ち帰りもしない)', S.get().run === null && gearAfter.items.length === 0 && !writes.includes('mh_rhythm_dungeon_gear_v1'), writes.join(' '));
  disk.mh_rhythm_dungeon_gear_v1 = gearBefore;
  // 壊れた潜り: 続きからを出さず、ほかの記録に触らない
  const keep = { ...disk }; writes.length = 0;
  disk.mh_rhythm_dungeon_run_v1 = JSON.stringify({ v: 1, course: 'middle', day: 'd1', floor: 'x', boons: 'y' });
  disk.mh_rhythm_dungeon_run_v1 = '{"v":9}';
  await S.load(); await S.update(() => null);
  ok('窓口: 壊れた潜りは続きからを出さず、ほかの記録に触らない', S.get().run === null && writes.length === 0 && ['mh_rhythm_dungeon_best_v1', 'mh_rhythm_dungeon_best_short_v1', 'mh_rhythm_dungeon_home_v1', 'mh_rhythm_dungeon_gear_v1'].every((k) => keep[k] === disk[k]));
  // 前の記録は消さず上書きせず読まない
  disk.mh_rhythm_dungeon_best_v1 = JSON.stringify({ hell: { depth: 7, score: 9, week: '2026-12-14', weekDepth: 7, weekScore: 9, runs: 2, clears: 0 } });
  const oldBest = disk.mh_rhythm_dungeon_best_v1;
  const wedStart = Date.parse('2026-12-23T03:30:00+09:00');
  disk.mh_rhythm_dungeon_run_v1 = JSON.stringify({ ...newRun('hell', wedStart, 'd3'), total: 5 });
  await openAt('d3', wedStart);
  await S.update((s) => (s.run ? ctx.close(s, g('rhythmDungeonAfterFloor')({ ...s.run, floor: 5, cleared: 4 }, { score: 5, cleared: true }, 800, null).state) : null));
  ok('自己ベスト: 前の形の記録(HELL 最深 B7/10)は消さず上書きしない', disk.mh_rhythm_dungeon_best_v1 === oldBest);
  const b2 = JSON.parse(disk.mh_rhythm_dungeon_best_short_v1);
  ok('自己ベスト: 新しい形の HELL 踏破は新しいキーへ(最深 5・踏破 1)', b2.hell.depth === 5 && b2.hell.clears === 1);
  // ミハリの添え書き c(12/17): 前の日の潜りの片付けが、記録を書いたあと・持ち帰りの印の前で止まった → 次に開いてもう一度片付けても回数は増えない
  const liveC = { ...newRun('middle', wedStart, 'd3'), total: 3, v2: true, floor: 2, cleared: 1, loot: [], gear: {}, doors: [], played: 1 };
  disk.mh_rhythm_dungeon_run_v1 = JSON.stringify(liveC);
  await openAt('d4', Date.parse('2026-12-23T04:30:00+09:00'));
  const runs1 = JSON.parse(disk.mh_rhythm_dungeon_best_short_v1).middle.runs;
  const homeAfter = JSON.parse(disk.mh_rhythm_dungeon_home_v1);
  disk.mh_rhythm_dungeon_run_v1 = JSON.stringify(liveC);              // 潜りが消える前に止まった
  disk.mh_rhythm_dungeon_home_v1 = JSON.stringify(homeAfter.filter((x) => x !== `middle:${liveC.startedAt}`)); // 持ち帰りの印も書く前に止まった
  await S.load(); await S.update(() => null);
  const runs2 = JSON.parse(disk.mh_rhythm_dungeon_best_short_v1).middle.runs;
  ok('窓口: 片付けが途中で止まって二度片付けても、回数(runs)は1回分', runs1 === firstRuns + 1 && runs2 === runs1 && S.get().run === null, `${runs1} → ${runs2}`);
  // ミハリの添え書き a(12/17): 読めなかった時は「読めた」ことにせず、前の日の潜りを片付けない・何も書かない
  disk.mh_rhythm_dungeon_run_v1 = JSON.stringify({ ...liveC, startedAt: liveC.startedAt + 1 });
  ctx.__day = 'd5'; writes.length = 0; ctx.__failRead = true;
  await S.load();
  ok('窓口: 読めない時は片付け(settleStale)も書き込みもしない(既定値で上書きしない)', writes.length === 0, writes.join(' '));
  ctx.__failRead = false;
  await S.load(); await S.update(() => null);
  ok('窓口: 読めるようになったら、次の load でもう一度読んで片付ける', S.get().run === null && writes.includes('mh_rhythm_dungeon_home_v1'), writes.join(' '));

  // 無限回廊は通常なら送信する。送信先はメモリだけ。月曜は拾った物だけ持ち帰り、記録と送信は増やさない。
  const sent = [];
  S.setSubmitter((s) => sent.push(s.last.startedAt));
  const endless = (nowMs) => ({ ...newRun('endless', nowMs, '前日', true), floor: 2, cleared: 1, played: 1, score: 125 });
  disk.mh_rhythm_dungeon_run_v1 = JSON.stringify(endless(tueStart));
  await openAt('当日', tueOpen);
  ok('窓口: 火曜4時をまたいだ無限回廊は記録して1回送る', S.get().best.endless.runs === 1 && sent.length === 1 && sent[0] === tueStart);
  const monStart = Date.parse('2026-12-28T03:30:00+09:00');
  const monOpen = Date.parse('2026-12-28T04:30:00+09:00');
  const weekly = { ...endless(monStart), loot: [{ ...item, uid: 'uweek1' }] };
  const beforeWeek = { ...disk };
  disk.mh_rhythm_dungeon_run_v1 = JSON.stringify(weekly);
  await openAt('前日', monStart);
  ok('窓口: 月曜4時の前なら続きを遊べる', S.get().run && S.get().run.startedAt === monStart);
  writes.length = 0;
  await openAt('当日', monOpen);
  const last = S.get().last;
  ok('窓口: 月曜4時をまたいだ無限回廊は記録・回数を変えない', last && last.startedAt === monStart && last.stale && last.crossed && S.get().run === null
    && ['mh_rhythm_dungeon_best_v1', 'mh_rhythm_dungeon_best_short_v1'].every((k) => beforeWeek[k] === disk[k] && !writes.includes(k)));
  ok('窓口: 週をまたいだ回は週間ランキングに送らない', sent.length === 1);
  const gear = JSON.parse(disk.mh_rhythm_dungeon_gear_v1);
  ok('窓口: 週をまたいでも拾った物を持ち帰り、持ち帰りの印を残す', gear.items.filter((x) => x.uid === 'uweek1').length === 1
    && JSON.parse(disk.mh_rhythm_dungeon_home_v1).includes(`endless:${monStart}`));
  disk.mh_rhythm_dungeon_run_v1 = JSON.stringify(weekly);
  disk.mh_rhythm_dungeon_gear_v1 = JSON.stringify({ ...gear, items: gear.items.filter((x) => x.uid !== 'uweek1') });
  writes.length = 0;
  await openAt('当日', monOpen);
  ok('窓口: 週替わりの片付けをやり直しても二重に持ち帰らず、送信もしない', S.get().run === null && sent.length === 1
    && !writes.includes('mh_rhythm_dungeon_gear_v1') && !S.get().gear.items.some((x) => x.uid === 'uweek1'));
};

// ===== 9: ランキングと入口 =====
ok('ランキング: 送るのは今のまま無限回廊だけ(送る条件の行を変えない)', /if \(patch\.last && patch\.last\.course === 'endless' && !patch\.last\.assisted && !patch\.last\.preview && !patch\.last\.crossed && submitter\)/.test(screen));
ok('ランキング: 無限回廊の記録は前のキーのまま(新しいキーに分けるのは段の回だけ)', /const short = rhythmDungeonRunTotal\(run\) > 0;/.test(screen) && g('rhythmDungeonRunTotal')(newRun('endless', after, 'd')) === 0);
const rankApi = read('monster-hero/src/parts/39-rhythm-dungeon-rank-api.jsx');
ok('ランキング: 表の名前と送る関数はそのまま', /put: 'rhythm_dungeon_weekly_put'/.test(rankApi) && /put: 'rhythm_dungeon_weekly_gear_put'/.test(rankApi));
ok('入口: 区切りから新しい階の数と新しい自己ベストを出す(前の記録は読まない)', /const bests = shortShown \? \(st\.best2 \|\| \{\}\) : st\.best;/.test(screen) && /rhythmDungeonFloorsOf\(id, Date\.now\(\), shortShown\)/.test(screen));
ok('お話: 踏破の数は前の記録と新しい記録を足す', g('rhythmDungeonStoryBest')({ middle: { clears: 0 } }, { middle: { clears: 1 } }).middle.clears === 1 && /rhythmDungeonStoryBest\(RHYTHM_DUNGEON_STORE\.get\(\)\.best, RHYTHM_DUNGEON_STORE\.get\(\)\.best2\)/.test(read('monster-hero/src/parts/60-app.jsx')));
ok('お話: 新しい形の最後のボスは前の形の最後のボスの言葉', (() => { const a = g('rhythmDungeonStoryBand')('middle', 3, 3); const b = g('rhythmDungeonStoryBand')('middle', 10, 0); return !!a && !!b && a.rows[0].t === b.rows[0].t; })());

run().then(() => {
  console.log(ng ? `NG ${ng} 件` : '全部 OK');
  process.exit(ng ? 1 : 0);
}).catch((e) => { console.log('NG 窓口を動かせない', e && e.stack); process.exit(1); });
