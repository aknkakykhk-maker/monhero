#!/usr/bin/env node
// node tools/mode/beat-quest-wear-lack-check.js
// ビートクエストの装備の見た目: 絵が一部だけ・全部読めなかった時に、足りないままの絵が控えに残らず、次に開いた時に読み直すかを、本物の部品で見る(ビルドは要らない)
//   1 一部だけ読めない → 読めた分だけ出る・4秒までは読み直さない → 電波が戻って開き直すと、全部そろい、名札が替わって、出ている絵へ知らせる
//   2 全部読めない → 装備なし → 戻ると出る / 3 重ねるのに失敗 → 描きかけを消して「装備なし」を返す(武器を持った体は、呼ぶ側が描く)
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), { transformSync } = require('@babel/core'), wear = require('./beat-quest-wear-inject.js');
const kitName = wear.FILES[wear.FILES.length - 1], read = (f) => fs.readFileSync(path.join(wear.DIR, f), 'utf8');
const kit = transformSync(read(kitName), { presets: [[require.resolve('@babel/preset-react'), { runtime: 'classic' }]], configFile: false, babelrc: false }).code;
let now = 1e6, reads = 0, signals = 0, boom = false; const bad = new Set(), dressed = [];
const ctx = vm.createContext({ console, setTimeout, Promise, Date: { now: () => now }, window: { localStorage: { getItem: () => null } }, storeSet: () => {}, React: {}, BEAT_QUEST_WEAR_ON: true, BEAT_QUEST_WEAR_IN: {}, BEAT_QUEST_WEAR_KIDS: { Mocchi: { arm: {} } }, BEAT_QUEST_WEAR_GEAR: {}, BEAT_QUEST_GRIP: { has: () => true },
  beatQuestMemberKey: (m) => m.sp, beatQuestWieldSee: () => ({ all: true, off: [] }), BEAT_QUEST_WIELD_SEE: { subs: new Set([() => { signals++; }]) }, msaStandSrc: () => 'stand', msxFxLoadImg: async (s) => { reads++; return [...bad].some((b) => s.includes(b)) ? null : { src: s }; }, beatQuestWearBakeAhead: async () => {},
  beatQuestWearDressed: async (w) => { dressed.push(Object.keys(w.gear)); return {}; }, beatQuestWearStage: async () => { throw Error('面'); }, beatQuestWearSide: () => { throw Error('横'); }, beatQuestWearTail: () => {}, beatQuestWearAfter: async () => null, beatQuestWearAfterSrc: () => '',
  BEAT_QUEST_WEAR_AREA: { n: 0 }, beatQuestWearSize: () => 0, beatQuestWearStill: async (arm) => { await ctx.ready(arm.wear); if (boom) throw Error('描けない'); return !!arm.wear.gear; } });
vm.runInContext(`${kit}\nvar ready = beatQuestWearReady;`, ctx);
const I = ctx.BEAT_QUEST_WEAR_IN, tick = () => new Promise((ok) => setTimeout(ok, 5)), names = (w) => Object.keys(w.gear || {}).join();
(async () => {
  const m = { sp: 'Mocchi', worn: [['chest-mask', 'U'], ['arm-ring', 't12']] };
  bad.add('chest-mask'); let w = I.of(m); const k0 = w.key; await I.ready(w); assert.equal(names(w), 'arm-ring', '読めた分だけ出す'); assert.equal(w.key, k0);
  bad.clear(); let n = reads; I.of(m); await tick(); assert.equal(reads, n, 'すぐには読み直さない');
  now += 5000; w = I.of(m); await tick(); assert.equal(names(w), 'chest-mask,arm-ring', '次に開いた時に、足りない絵を読み直す'); assert.notEqual(w.key, k0, '足りないまま焼いた控えを使わない'); assert.equal(signals, 1, '出ている絵へ知らせる');
  const k1 = w.key; n = reads; now += 5000; assert.equal(I.of(m).key, k1); await tick(); assert.equal(reads, n, 'そろった後は読み直さない'); assert.equal(signals, 1);
  console.log('OK 一部だけ読めない時は、控えに残さず、次に開いた時に読み直す');

  const p = { sp: 'Mocchi', worn: [['charm-nut', 'U']] }; bad.add('charm-nut'); w = I.of(p); const k2 = w.key; assert.equal(await I.still({ wear: w }, { getTransform: () => 0 }), false); assert.equal(w.gear, null);
  now += 5000; I.of(p); await tick(); assert.equal(I.of(p).key, k2, 'まだ読めない間は、名札を替えない(焼き直しをくり返さない)'); assert.equal(signals, 1);
  bad.clear(); now += 5000; I.of(p); await tick(); w = I.of(p); assert.equal(names(w), 'charm-nut'); assert.notEqual(w.key, k2); assert.equal(signals, 2);
  console.log('OK 全部読めない時も、装備なしの絵が「装備あり」の控えに残らない');

  boom = true; let wiped = 0, set = null; const cv = { set width(v) { wiped++; }, get width() { return 9; } }, x = { canvas: cv, getTransform: () => 'M', setTransform: (v) => { set = v; } }, k3 = w.key;
  assert.equal(await I.still({ wear: w }, x), false, '重ねるのに失敗したら「装備なし」'); assert.equal(wiped, 1); assert.equal(set, 'M');
  const list = [1], f = {}; await I.stage(f, null, null, { wear: w }, list); assert.equal(f.wear, null); assert.equal(list.length, 1); assert.equal(I.side(), null);
  boom = false; now += 5000; I.of(p); await tick(); assert.notEqual(I.of(p).key, k3, '失敗した時も、次に開いた時にやり直す');
  console.log('OK 重ねるのに失敗しても、武器を持った体は残る');
})().catch((e) => { console.error('NG', e.message); process.exit(1); });
