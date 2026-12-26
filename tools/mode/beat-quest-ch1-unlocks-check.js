#!/usr/bin/env node
// 第1章の解放境界。画面を通らない操作も素材を使えないことを実際の入口で検査する。
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const src = fs.readFileSync(path.join(__dirname, '../../monster-hero/src/parts/80-screen-rhythm-quest.jsx'), 'utf8');
const between = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i + 1); assert(i >= 0 && j > i, a); return src.slice(i, j); };
let progress = null, calls = 0, trial = false; // trial … 体験版の形(進化・限界突破を閉じる)
const env = { beatQuestTrialForm: () => trial, beatQuestStoryLoad: async () => progress, BEAT_QUEST_STORE: { update: () => { calls++; return true; } } };
vm.createContext(env);
vm.runInContext(between('const BEAT_QUEST_CH1_FORGE_EP', '// まとめて分解') + between('const BEAT_QUEST_CH1_COACH', 'const BeatQuestRunResult') +
  '\nObject.assign(globalThis,{beatQuestChapterForgeOpen,beatQuestChapterResultCoach,BEAT_QUEST_CH1_GROW_COACH,beatQuestEnhanceGear,beatQuestEnhanceWeapon,beatQuestEvolveGear,beatQuestEvolveWeapon,beatQuestLimitGear,beatQuestInheritGear,beatQuestRerollGear});', env);
(async () => {
  const ops = [['plus',4,'EnhanceGear'], ['plus',4,'EnhanceWeapon'], ['star',5,'EvolveGear'], ['star',5,'EvolveWeapon'], ['limit',6,'LimitGear'], ['inherit',7,'InheritGear'], ['reroll',8,'RerollGear']];
  let boundaries = 0;
  for (const saved of [null,{}, { cleared: '8' }, ...Array.from({ length: 11 }, (_, n) => ({ cleared: Array.from({ length: n }, (_, i) => i + 1) }))]) {
    progress = saved;
    for (const [mode, ep, fn] of ops) {
      const open = Array.isArray(saved?.cleared) && saved.cleared.includes(ep);
      const before = calls;
      assert.equal(env.beatQuestChapterForgeOpen(progress, mode), open);
      assert.equal(await env['beatQuest' + fn]('主', '刻印', '素材'), open);
      assert.equal(calls - before, open ? 1 : 0); boundaries++;
    }
  }
  // 体験版の形: 進化・限界突破は、全部クリアしても開かず、押す側も素材を使わない。強化・継承・作り直しは同じ話で開く
  trial = true; progress = { cleared: Array.from({ length: 10 }, (_, i) => i + 1) };
  for (const [mode, , fn] of ops) { const open = mode !== 'star' && mode !== 'limit', before = calls; assert.equal(env.beatQuestChapterForgeOpen(progress, mode), open, '体験版 ' + mode); assert.equal(await env['beatQuest' + fn]('主', '刻印', '素材'), open); assert.equal(calls - before, open ? 1 : 0); }
  trial = false;
  assert.equal(env.beatQuestChapterForgeOpen({ cleared: [4] }, 'unknown'), false);
  const show = (no, x = {}, side = 'win', noGear = false, grow = null) => env.beatQuestChapterResultCoach({ over: side, run: { story: no, ended: true, firstClear: true, drop: [], got: ['plain_sword'], ...x } }, noGear, grow);
  trial = true; for (const n of [5, 6]) assert.equal(show(n), null, '体験版は進化・限界突破の知らせを出さない'); for (const n of [1, 4, 7, 8]) assert.ok(show(n)); trial = false;
  const announcements = {1:'装備',4:'強化',5:'進化',6:'限界突破',7:'継承',8:'作り直し'};
  let notices = 0;
  for(let n=1;n<=12;n++){
    if(announcements[n]) assert.ok(show(n)[0].includes(announcements[n])); else assert.equal(show(n),null);
    for(const x of [{firstClear:false},{firstClear:undefined},{ended:false},{replayPlan:[{}]},{drop:['plain_sword'],dropTaken:''}]) {assert.equal(show(n,x),null);notices++;}
    for(const side of ['lose','time',null]){assert.equal(show(n,{},side),null);notices++;}
    assert.equal(show(n,{},'win',true),null);notices+=2;
  }
  for(const got of [[],null,undefined]) assert.equal(show(1,{got,drop:['plain_sword'],dropTaken:'skip'}),null);
  assert.ok(show(1,{drop:['plain_sword'],dropTaken:'plain_sword'}));
  assert.ok(show(1,{drop:['plain_sword'],dropTaken:'skip',got:['twin_bell']})); // 手下の戦利品は既に受領済み
  // 新しい武器を持っている時は「育てる」の知らせ。実際に開く話(BEAT_QUEST_FARM_OPEN / BEAT_QUEST_CRAFT_OPEN)と同じ話で出て、鍛冶場の言葉は出ない
  const part = (f, n) => { const t = fs.readFileSync(path.join(__dirname, '../../monster-hero/src/parts', f), 'utf8'), m = new RegExp('const ' + n + ' = Object\\.freeze\\((\\{[^}]*\\})\\)').exec(t); assert(m, n); return vm.runInNewContext('(' + m[1] + ')'); };
  const farm = part('39-beat-quest-farm.jsx', 'BEAT_QUEST_FARM_OPEN'), craft = part('39-beat-quest-auto.jsx', 'BEAT_QUEST_CRAFT_OPEN');
  const lab = Number(/const BEAT_QUEST_LAB_EP = (\d+);/.exec(fs.readFileSync(path.join(__dirname, '../../monster-hero/src/parts/39-beat-quest-lab.jsx'), 'utf8'))[1]); // 研究所になる話(博士に会う話)
  const want = { [farm.plus]: '強化', [craft.craft]: '作る', [lab]: '研究所', [farm.dup]: '重ねる', [farm.insc]: '刻印', [craft.legend]: '伝説を作る' };
  assert.deepEqual(Object.fromEntries(Object.entries(env.BEAT_QUEST_CH1_GROW_COACH).map(([n, v]) => [n, v[0]])), want);
  for (let n = 1; n <= 12; n++) for (const insc of [true, false]) { const c = show(n, {}, 'win', false, { insc }), name = n === 1 ? '装備工房' : n === farm.insc && !insc ? null : want[n] || null; assert.equal(c ? c[0] : null, name); if (c) assert.ok(!/鍛冶場|限界突破|進化/.test(c.join())); notices++; }
  console.log('合格：鍛冶場の可否と更新入口 '+boundaries+'組、初回／再戦／未受領など '+(notices+5)+'組。');
})().catch((e)=>{console.error(e);process.exitCode=1;});
