// 物語・修行の経験値表と、既存の成績・難しさ補正を実装で確かめる。
'use strict';
const assert = require('node:assert/strict');
const { Q } = require('./beat-quest-measure');
for (const [lv, need] of [[1, 58], [2, 87], [5, 174], [10, 319], [20, 6151], [30, 12134]]) {
  assert.equal(Q.beatQuestExpToNext(lv), need, 'Lv' + lv + 'の必要経験値');
}
const plain = (lv) => Math.round(29 * (lv + 1) * (1 + (lv - 1) ** 0.75));
// Lv10 までは同じ強さの話を1回で1つ上がる・Lv20 からは前と同じ・間は毎回増える。どの Lv でも前より多くは要らない(貯めた経験値の Lv が下がらない・r1223-373)
for (let lv = 1; lv <= 10; lv++) assert.equal(Q.beatQuestExpToNext(lv), Q.beatQuestAdventureBaseExp(lv));
for (let lv = 1; lv < 120; lv++) { assert(Q.beatQuestExpToNext(lv) < Q.beatQuestExpToNext(lv + 1), 'Lv' + lv + 'の次の方が重い'); if (lv <= 50) assert(Q.beatQuestExpToNext(lv) <= plain(lv)); if (lv >= 20 && lv <= 50) assert.equal(Q.beatQuestExpToNext(lv), plain(lv)); }
assert.equal(Q.beatQuestExpToNext(50), plain(50));
assert.equal(Q.beatQuestExpToNext(51), Math.round(plain(51) * 1.04));
assert.equal(Q.beatQuestExpToNext(60), Math.round(plain(60) * 1.40));
assert.equal(Q.beatQuestLevelOf(57).lv, 1);
assert.equal(Q.beatQuestLevelOf(58).lv, 2);
assert.equal(Q.beatQuestLevelOf(58 + 87).lv, 3);
// 物語だけで、第9話を終えると Lv10
assert.equal(Q.beatQuestLevelOf([1, 2, 3, 4, 5, 6, 7, 8, 9].reduce((n, no) => n + Q.beatQuestAdventureBaseExp(no), 0)).lv, 10);
const calc = (run, kind, kinds, rate = 80, tier = 2, over = 'win') =>
  Q.beatQuestFightExp({ over, run, foe: { kind }, log: [{ k: 'ally', rate }], tier }, kinds);
for (let lv = 1; lv <= 26; lv++) {
  const basal = 29 * (lv + 1);
  assert.equal(Q.beatQuestAdventureBaseExp(lv), basal);
  for (const [rate, rateScale] of [[50, .6/.8], [60, .6/.8], [80, 1], [100, 1.25]]) {
    for (const [tier, tierScale] of [[1,.8], [2,1], [3,1.25], [4,1.5], [5,1.8]]) {
      const win = { train: 'c1_gate', trainLv: lv };
      assert.equal(calc(win, 'boss', ['boss'], rate, tier), Math.round(basal * rateScale * tierScale));
      assert.equal(calc(win, 'boss', ['boss'], rate, tier, 'lose'), 0);
      for (const [second, weight] of [['minion',1],['elite',2],['mimic',3]]) {
        const kinds = ['minion', second, 'boss'];
        const sum = kinds.reduce((n,k,step) => n + calc({ story: lv, step }, k, kinds, rate, tier), 0);
        assert.equal(sum, Math.round(basal * (rateScale * tierScale)), '道中を含む遠征の配分');
      }
    }
  }
}
assert.equal(calc({ story:1 }, 'boss', ['boss']), 58);
// 新しい武器の隊が話より強すぎる時だけ減る。2つ上までは同じ・1つごとに2割・5% で止まる。初めてのクリアと、今までの武器の隊は減らない
{ const f = (lv, run = {}, armed = true) => Q.beatQuestFightExp({ over: 'win', armed, members: [{ lv }, { lv }, { lv }], run: { story: 10, ...run }, foe: { kind: 'boss' }, log: [{ k: 'ally', rate: 80 }], tier: 2 }, ['boss']) / 319;
  for (const [lv, k] of [[1, 1], [10, 1], [12, 1], [13, 0.8], [15, 0.4], [17, 0.05], [40, 0.05]]) assert(Math.abs(f(lv) - k) < 0.005, `Lv${lv}: ${f(lv)}`);
  assert.equal(f(40, { firstClear: true }), 1); assert.equal(f(40, {}, false), 1); }
assert.equal(calc({}, 'boss', ['boss']), 38);
console.log('経験値表・Lv境界・物語の配分・修行の勝敗・難しさと成績補正・週ボスの従来値を確認');
