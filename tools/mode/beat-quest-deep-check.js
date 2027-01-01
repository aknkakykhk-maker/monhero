#!/usr/bin/env node
// 第2章からの育つ道(社長 r1226-710・742): 強化の上限+20・+10からの成功率80%・第2章の経験値が減らない事と、第1章と保存が動かない事を見張る
'use strict';
const assert = require('node:assert/strict');
// --closed … 第2章が閉じている(公開の印が切の)本番と同じ形。だれの上限も変わらない
const closed = process.argv.includes('--closed');
require('./beat-quest-port-world').use(closed ? { text: [['80-screen-rhythm-quest.jsx', /const beatQuestLastChapter = .*/, 'const beatQuestLastChapter = () => BEAT_QUEST_TRIAL_LAST_CHAPTER;']] } : {});
const { Q, empty, equipment } = require('./beat-quest-port-run');
const at = (cleared) => { equipment(empty(['Mocchi', 'Tiger', 'Suezo'], 1, cleared)); }; // 画面と同じく、話の記録を読んだ時に進み具合が決まる
const armor = (tier, plus) => ({ uid: Q.beatQuestArmorUidOf('t' + tier), from: 'quest', ...Q.beatQuestArmorDropMeta('wood_shield', tier, 'N'), plus });
const weapon = (tier, plus) => Q.beatQuestNormalizeArm({ uid: 'w' + tier, form: 'sword', rarity: 'N', tier, plus, dup: 0 });
const old = (n) => (n < 5 ? 1 : [.8, .7, .6, .5, .4][n - 5] ?? (n < 15 ? .4 : n < 20 ? .35 : .3));
for (const [cleared, open] of [[0, false], [9, false], [10, true], [20, true]]) {
  const deep = open && !closed;
  at(cleared);
  assert.equal(Q.beatQuestDeepNow(), deep, '開く時がちがう 第' + cleared + '話まで');
  for (let tier = 1; tier <= 14; tier++) {
    const base = 10 + 2 * (tier - 1), top = base + (deep ? 20 : 0);
    assert.equal(Q.beatQuestArmPlusMax(weapon(tier, 0)), top);
    assert.equal(Q.beatQuestGearForgeQuote(armor(tier, 0)).max, top);
    // 育てた分は、進み具合を読む前でも切り詰めない
    assert.equal(weapon(tier, base + 20).plus, base + 20);
    assert.equal(weapon(tier, 999).plus, base + 20);
    assert.equal(Q.beatQuestGearForgeQuote(armor(tier, base + 20)).plus, base + 20);
    for (let n = 0; n < top; n++) {
      const want = deep && n >= 10 ? .8 : old(n);
      assert.equal(Q.beatQuestWeaponForgeRate(n), want, '武器の成功率 +' + n);
      assert.equal(Q.beatQuestGearForgeQuote(armor(tier, n)).rate, want, '防具の成功率 +' + n);
      assert.equal(Q.beatQuestGearForgeQuote(armor(tier, n)).cost, 2 * (n + 1));
    }
  }
}
// 経験値: 第1章は前のまま、第2章だけ減らない
const fade = (ch, lv, no) => Q.beatQuestExpFade({ armed: true, run: { ch }, members: [{ lv }] }, no);
for (let lv = 1; lv <= 40; lv++) for (let no = 1; no <= 10; no++) assert.equal(fade(1, lv, no), Math.max(.05, Math.min(1, 1 - .2 * (lv - no - 2))));
for (let lv = 1; lv <= 40; lv++) for (let no = 11; no <= 20; no++) assert.equal(fade(2, lv, no), 1);
if (!closed) require('node:child_process').execFileSync(process.execPath, [__filename, '--closed'], { stdio: 'inherit' });
console.log((closed ? '第2章が閉じている形: ' : '') + '育つ道: 上限・成功率・経験値と、第1章・保存が動かない事を確認');
