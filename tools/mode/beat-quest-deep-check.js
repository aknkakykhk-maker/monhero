#!/usr/bin/env node
// 第2章からの育つ道(社長 r1226-710・742): 第2章の経験値が減らない事と、強化の上限・読む時の数が、章でも装備ランクでも変わらない事を見張る(上限は限界突破で決まる・beat-quest-limit-check.js)
'use strict';
const assert = require('node:assert/strict');
// --closed … 第2章が閉じている(公開の印が切の)本番と同じ形。だれの上限も変わらない
const closed = process.argv.includes('--closed');
require('./beat-quest-port-world').use(closed ? { text: [['80-screen-rhythm-quest.jsx', /const beatQuestLastChapter = .*/, 'const beatQuestLastChapter = () => BEAT_QUEST_TRIAL_LAST_CHAPTER;']] } : {});
const { Q, empty, equipment } = require('./beat-quest-port-run');
const at = (cleared) => { equipment(empty(['Mocchi', 'Tiger', 'Suezo'], 1, cleared)); }; // 画面と同じく、話の記録を読んだ時に進み具合が決まる
const armor = (tier, plus) => ({ uid: Q.beatQuestArmorUidOf('t' + tier), from: 'quest', ...Q.beatQuestArmorDropMeta('wood_shield', tier, 'N'), plus });
const weapon = (tier, plus) => Q.beatQuestNormalizeArm({ uid: 'w' + tier, form: 'sword', rarity: 'N', tier, plus, dup: 0 });
for (const cleared of [0, 9, 10, 20]) {
  at(cleared);
  for (let tier = 1; tier <= 14; tier++) {
    const base = 10 + 2 * (tier - 1);
    assert.equal(Q.beatQuestArmPlusMax(weapon(tier, 0)), 10); // 武器の上限は限界突破で決まり、装備ランクと章では変わらない(r1226-944・beat-quest-limit-check.js)
    assert.equal(Q.beatQuestGearForgeQuote(armor(tier, 0)).max, 10); assert.equal(Q.beatQuestGearPlusReadOf(armor(tier, 0)), base + 20); // 袋に書いてよい数(前の版が読める数。変えない)
    // 育てた分は、進み具合を読む前でも切り詰めない
    assert.equal(weapon(tier, base + 20).plus, base + 20);
    assert.equal(weapon(tier, 999).plus, 100);
    assert.equal(Q.beatQuestGearForgeQuote(armor(tier, base + 20)).plus, base + 20); assert.equal(Q.beatQuestGearForgeQuote(armor(tier, 999)).plus, 100);
    for (let n = 0; n < 100; n++) {
      assert.equal(Q.beatQuestWeaponForgeRate(n), 1, '武器の成功率 +' + n); // 強化は失敗しない(r1226-950)
      const q = Q.beatQuestGearForgeQuote({ ...armor(tier, n), rarity: 'L', dup: 10 }); assert.equal(q.rate, 1, '防具の成功率 +' + n); assert.equal(q.cost, 2 * (n + 1));
    }
  }
}
// 経験値: 第1章は前のまま、第2章だけ減らない
const fade = (ch, lv, no) => Q.beatQuestExpFade({ armed: true, run: { ch }, members: [{ lv }] }, no);
for (let lv = 1; lv <= 40; lv++) for (let no = 1; no <= 10; no++) assert.equal(fade(1, lv, no), Math.max(.05, Math.min(1, 1 - .2 * (lv - no - 2))));
for (let lv = 1; lv <= 40; lv++) for (let no = 11; no <= 20; no++) assert.equal(fade(2, lv, no), 1);
if (!closed) require('node:child_process').execFileSync(process.execPath, [__filename, '--closed'], { stdio: 'inherit' });
console.log((closed ? '第2章が閉じている形: ' : '') + '育つ道: 経験値と、上限・読む時の数が章で変わらない事を確認');
