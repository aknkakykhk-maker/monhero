#!/usr/bin/env node
// ビートクエストのクリティカル(台帳 r1218-002・monster-hero/src/parts/39-beat-quest-turn.jsx の BEAT_QUEST_CRIT)を確かめる。
//   node tools/mode/beat-quest-critical-check.js
// 見ること: 抽選の入口(MARVELOUS 50%)・95% 以上は確定・ALL MARVELOUS の称号でスーパー・整数で数える(949/1000 は確定にしない)/
//   当選率は MARVELOUS が増えるほど下がらない / 同じ手番はいつも同じ結果(抽選は1回きり・予測は抽選しない)/
//   物語・修行・今週のボスで同じ(社長 12/18「今週のボスにも入れる」)・前の会心(型の技だけ ×1.5)は残っていない
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let ng = 0;
const ok = (name, cond, note = '') => { if (!cond) ng++; console.log(`${cond ? 'OK' : 'NG'} ${name}${note ? ` (${note})` : ''}`); };

const ctx = { Math, Object, Array, JSON, String, Number, Set, RHYTHM_LANE_COUNT: 6,
  ALL_PLAYER_MONSTERS: { Mocchi: { baseGuts: 140 }, Tiger: { baseGuts: 110 }, Pixie: { baseGuts: 170 } },
  beatQuestMemberStats: (m) => ({ sp: m.sp, lv: 1, atk: 14, hp: 100 }) };
vm.createContext(ctx);
const expBase = read('monster-hero/src/parts/39-beat-quest.jsx').match(/^const beatQuestAdventureBaseExp = [^\n]+;/m);
if (!expBase) throw new Error('敵Lvの経験値の式が見つからない');
vm.runInContext(`${read('monster-hero/data/assistant-masmon-techs.js')}\n${expBase[0]}\n${read('monster-hero/src/parts/39-beat-quest-turn.jsx')}
this.Q={BEAT_QUEST_CRIT,BEAT_QUEST_FORMULA,beatQuestCritChance,beatQuestCritOf,beatQuestPerfOf,beatQuestTurnApply,beatQuestTurnNow,beatQuestRunStart,BEAT_QUEST_TURN_BOSSES,beatQuestTechById,beatQuestSupportOf};`, ctx);
const Q = ctx.Q, C = Q.BEAT_QUEST_CRIT;

// 1. 数字の決まり
ok('通常の倍率は 1.3・スーパーは 1.8(決定)', C.mul === 1.3 && C.superMul === 1.8);
ok('当選率は 50%→10%・80%→50%・95%→確定の曲線(10 + 90 × ((割合 − 50) ÷ 45)²)', Q.beatQuestCritChance(50) === 10 && Math.abs(Q.beatQuestCritChance(80) - 50) < 1e-9 && Math.abs(Q.beatQuestCritChance(70) - (10 + 90 * (20 / 45) ** 2)) < 1e-9 && Q.beatQuestCritChance(95) === 100);
ok('抽選は MARVELOUS 50% から・95% で確定', C.from === 50 && C.sure === 95 && Q.beatQuestCritChance(49.99) === 0 && Q.beatQuestCritChance(50) > 0 && Q.beatQuestCritChance(95) === 100);
let mono = true; for (let x = 0; x <= 1000; x++) for (const bonus of [0, 10, 20]) if (Q.beatQuestCritChance(x / 10, bonus) + 1e-9 < Q.beatQuestCritChance((x - 1) / 10, bonus)) mono = false;
ok('当選率は MARVELOUS が増えても下がらない(上乗せ 0・10・20)', mono);
ok('95% 未満は上乗せがあっても確定にしない(上限 cap)', Q.beatQuestCritChance(94.9, 50) === C.cap && C.cap < 100);

// 2. 手番の結果(演奏の結果から)
const res = (m, n, extra = {}) => ({ judgments: { MARVELOUS: m, EXCELLENT: n - m }, precise: 0, cleared: true, ...extra });
const st = { run: { seed: 7, story: 3, step: 0 }, round: 1, log: [] };
const plain = { habit: 'heavy' }, critT = { habit: 'crit' };
const kOf = (r, t = plain, s = st) => Q.beatQuestCritOf(s, 0, {}, t, Q.beatQuestPerfOf(r, t.habit)).k;
ok('MARVELOUS 半分未満は出ない', kOf(res(49, 100)) === 0 && kOf(res(0, 20)) === 0);
ok('95% 以上は確定(19/20・950/1000)', kOf(res(19, 20)) === 1 && kOf(res(950, 1000)) === 1);
ok('949/1000 は確定にしない(整数で数える)', Q.beatQuestCritOf(st, 0, {}, plain, Q.beatQuestPerfOf(res(949, 1000), 'heavy')).chance < 100);
ok('ALL MARVELOUS の称号でスーパー', kOf(res(20, 20, { allMarvelous: true })) === 2);
ok('全部 MARVELOUS でも称号が無ければ(刻みの取りこぼし・アシスト)ふつうの確定', kOf(res(20, 20)) === 1);
ok('終わりまで叩いていない(cleared: false)は出ない', kOf(res(20, 20, { cleared: false, allMarvelous: true })) === 0);
ok('判定が無い・壊れた結果は出ない', kOf({}) === 0 && kOf({ judgments: { MARVELOUS: 'x' } }) === 0 && kOf(null) === 0);
// 抽選の出方: 同じ手番は同じ結果・手番が違えば散らばる
const p70 = Q.beatQuestPerfOf(res(14, 20), 'heavy');
const same = [0, 1, 2].map(() => Q.beatQuestCritOf(st, 0, {}, plain, p70).k);
ok('同じ手番はいつも同じ結果(開き直し・予測で引き直さない)', same.every((k) => k === same[0]));
let hit = 0; const N = 2000; for (let i = 0; i < N; i++) hit += Q.beatQuestCritOf({ ...st, log: new Array(i) }, 0, {}, plain, p70).k;
const want = Q.beatQuestCritChance(70);
ok('当選の割合は当選率に近い(M70%・2000手)', Math.abs((hit / N) * 100 - want) < 4, `${((hit / N) * 100).toFixed(1)}% / 当選率 ${want.toFixed(1)}%`);
ok('クリティカルの型は当選率もダメージも上乗せ', Q.beatQuestCritOf(st, 0, {}, critT, p70).chance === Q.beatQuestCritChance(70, C.habitRate) && Q.beatQuestCritOf(st, 0, {}, critT, Q.beatQuestPerfOf(res(20, 20), 'crit')).mul === Math.round((C.mul + C.habitDmg) * 1000) / 1000);
ok('装備のクリ率・クリダメは上限まで', Q.beatQuestCritOf(st, 0, { fx: { critRate: 99, critDmg: 9 } }, plain, p70).chance === Q.beatQuestCritChance(70, C.gearRateMax) && Q.beatQuestCritOf(st, 0, { fx: { critDmg: 9 } }, plain, Q.beatQuestPerfOf(res(20, 20), 'heavy')).mul === C.mul + C.gearDmgMax);
ok('予測(critForce)は抽選しない', Q.beatQuestCritOf(st, 0, {}, plain, { critForce: 0, done: true, mJ: 20, nJ: 20, allMarv: true }).k === 0 && Q.beatQuestCritOf(st, 0, {}, plain, { critForce: 2 }).k === 2);

// 3. 戦いの中: 物語は新しい倍率・今週のボスは前のまま
const party = { members: [{ sp: 'Mocchi', exp: 0 }, { sp: 'Tiger', exp: 0 }, { sp: 'Pixie', exp: 0 }] };
const boss = Q.BEAT_QUEST_TURN_BOSSES[0];
const firstAlly = (b) => { let x = b; for (let g = 0; g < 20; g++) { const now = Q.beatQuestTurnNow(x); if (now.who === 'ally') { const m = x.members[now.i]; const id = m.techs.find((tid) => { const t = Q.beatQuestTechById(m.sp, tid, m); return t && !Q.beatQuestSupportOf(t) && t.habit !== 'crit'; }); if (id) return { b: x, i: now.i, id }; } x = Q.beatQuestTurnApply(x, 1, now.who === 'ally' ? x.members[now.i].techs[0] : null); } return null; };
const story = Q.beatQuestRunStart({ party, boss, tier: 2, seed: 7 }); story.run.story = 3;
const s1 = firstAlly(story);
const hitOf = (b, id, perf) => { const r = Q.beatQuestTurnApply(b, perf, id); return r.log[r.log.length - 1]; };
if (s1) {
  const base = hitOf(s1.b, s1.id, Q.beatQuestPerfOf(res(18, 20), 'heavy'));
  const sure = hitOf(s1.b, s1.id, Q.beatQuestPerfOf(res(19, 20), 'heavy'));
  const sup = hitOf(s1.b, s1.id, Q.beatQuestPerfOf(res(20, 20, { allMarvelous: true }), 'heavy'));
  const none = hitOf(s1.b, s1.id, { ...Q.beatQuestPerfOf(res(19, 20), 'heavy'), critForce: 0 });
  ok('物語: 95% で確定のクリティカル(記録に crit)', sure.crit === true && !sure.superCrit);
  ok('物語: クリティカルは同じ成績の外れの 1.3 倍(四捨五入の ±1)', Math.abs(sure.v - Math.round(none.v * C.mul)) <= 1, `${none.v} → ${sure.v}`);
  ok('物語: ALL MARVELOUS はスーパー(記録に superCrit)', sup.crit === true && sup.superCrit === true && sup.v > sure.v, `${base.v} / ${sure.v} / ${sup.v}`);
} else ok('物語の味方の番が見つかる', false);
const weekly = Q.beatQuestRunStart({ party, boss, tier: 2, seed: 7 });
const w1 = firstAlly(weekly);
if (w1) {
  const a = hitOf(w1.b, w1.id, Q.beatQuestPerfOf(res(20, 20, { allMarvelous: true }), 'heavy'));
  const z = hitOf(w1.b, w1.id, { ...Q.beatQuestPerfOf(res(20, 20, { allMarvelous: true }), 'heavy'), critForce: 0 });
  const lo = hitOf(w1.b, w1.id, Q.beatQuestPerfOf(res(11, 20), 'crit'));
  ok('今週のボス: 型でない技でも ALL MARVELOUS はスーパー(1.8 倍)', a.crit === true && a.superCrit === true && Math.abs(a.v - Math.round(z.v * C.superMul)) <= 1, `${z.v} → ${a.v}`);
  ok('今週のボス: 前の会心(型の技・MARVELOUS 55% で必ず ×1.5)は無い', lo.critP !== undefined && lo.critP < 100);
} else ok('今週のボスの味方の番が見つかる', false);

console.log(ng ? `NG ${ng} 件` : 'すべて OK');
process.exit(ng ? 1 : 0);
