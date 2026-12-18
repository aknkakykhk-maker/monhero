// 物語・修行の経験値表と、既存の成績・難しさ補正を実装で確かめる。
'use strict';
const assert = require('node:assert/strict');
const { Q } = require('./beat-quest-measure');
for (const [lv, need] of [[1, 58], [2, 174], [5, 666], [10, 1977], [20, 6151], [30, 12134]]) {
  assert.equal(Q.beatQuestExpToNext(lv), need, 'Lv' + lv + 'の必要経験値');
}
const plain = (lv) => Math.round(29 * (lv + 1) * (1 + (lv - 1) ** 0.75));
assert.equal(Q.beatQuestExpToNext(50), plain(50));
assert.equal(Q.beatQuestExpToNext(51), Math.round(plain(51) * 1.04));
assert.equal(Q.beatQuestExpToNext(60), Math.round(plain(60) * 1.40));
assert.equal(Q.beatQuestLevelOf(57).lv, 1);
assert.equal(Q.beatQuestLevelOf(58).lv, 2);
assert.equal(Q.beatQuestLevelOf(58 + 3 * 58).lv, 3);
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
assert.equal(calc({}, 'boss', ['boss']), 38);
console.log('経験値表・Lv境界・物語の配分・修行の勝敗・難しさと成績補正・週ボスの従来値を確認');
