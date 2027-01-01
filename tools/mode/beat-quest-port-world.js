// 測る時だけ、本体の数や印を差し替える。本体のファイルは変えない。beat-quest-measure.js を読む前に use() を1回だけ呼ぶ。
//   armStat: false … 味方の武器の能力を外す / armFoe: false … 武器の能力の分の、敵の伸びを外す / items: false … 隊の道具の分の、敵の伸びを外す / new4: false … 新しい武器4種を外す
//   insc: false … 武器の刻印を外す / gc: true … 防具とアクセを「作る」の印を入れる / perk: false … アビリティを外す
//   text: [[ファイルの終わり, 正規表現, 置き換え]] … そのほかの差し替え(当たらなければ止まる)
'use strict';
const fs = require('node:fs');
const ONE = 'Object.freeze([[1, 1, 1]]);';
const RULES = {
  armStat: [false, [['39-beat-quest-arm.jsx', /const statOn = /, 'const statOn = false && ']]],
  armFoe: [false, [['39-beat-quest-arm.jsx', /const BEAT_QUEST_ARM_FOE_UP = .*/, 'const BEAT_QUEST_ARM_FOE_UP = ' + ONE]]],
  items: [false, [['39-beat-quest-items.jsx', /const BEAT_QUEST_ITEM_FOE_UP = .*/, 'const BEAT_QUEST_ITEM_FOE_UP = ' + ONE]]],
  new4: [false, [['39-beat-quest-weapon.jsx', /const BEAT_QUEST_NEW4_ON = true/, 'const BEAT_QUEST_NEW4_ON = false']]],
  insc: [false, [['39-beat-quest-arm-insc.jsx', /const BEAT_QUEST_AI_ON = true/, 'const BEAT_QUEST_AI_ON = false']]],
  gc: [true, [['39-beat-quest-gear-craft.jsx', /const BEAT_QUEST_GC_ON = false/, 'const BEAT_QUEST_GC_ON = true']]],
};
function use(world = {}) {
  const list = [...(world.text || []), ...Object.entries(RULES).flatMap(([k, [on, rows]]) => (world[k] === on ? rows : []))], read = fs.readFileSync;
  if (!list.length) return;
  fs.readFileSync = function (p, ...a) {
    let r = read.call(this, p, ...a);
    if (typeof r === 'string') for (const [file, re, to] of list) if (String(p).endsWith(file)) {
      if (!re.test(r)) throw Error('差し替える所が無い ' + file + ' ' + re);
      r = r.replace(re, to);
    }
    return r;
  };
}
// 本体が今、敵に掛けている上乗せ [ライフ, 攻撃](武器の能力 × 隊の道具)
const table = (file, name) => Function('return ' + new RegExp('const ' + name + ' = Object\\.freeze\\((.*)\\);').exec(fs.readFileSync(__dirname + '/../../monster-hero/src/parts/' + file, 'utf8'))[1])();
const ARM_UP = table('39-beat-quest-arm.jsx', 'BEAT_QUEST_ARM_FOE_UP'), ITEM_UP = table('39-beat-quest-items.jsx', 'BEAT_QUEST_ITEM_FOE_UP');
const gameUp = (no) => {
  const at = (L) => { const k = L.findIndex((r) => r[0] >= no); if (k < 0) return L.at(-1).slice(1); if (!k || L[k][0] === no) return L[k].slice(1); const u = (no - L[k - 1][0]) / (L[k][0] - L[k - 1][0]); return [1, 2].map((i) => L[k - 1][i] + (L[k][i] - L[k - 1][i]) * u); };
  const a = at(ARM_UP), b = at(ITEM_UP); return [a[0] * b[0], a[1] * b[1]];
};
// 第2章のボスの数だけを、案の数に替えて戦わせる(plan.mod)。foe … { 話: [ライフ, 攻撃] }。割り戻した敵への倍率で書く(beat-quest-port-total.js の --foe と同じ)。道中・周回・修行は今のまま
const bossMod = (Q, foe) => (b) => {
  const r = b.run, x = b.foe.kind === 'boss' && r && r.story && !r.lap && !r.train && foe[r.story]; if (!x) return b;
  const up = gameUp(r.story); return Q.beatQuestFoePower(b, { bossHp: x[0] / up[0], bossAtk: x[1] / up[1] }, true);
};
module.exports = { use, gameUp, bossMod };
