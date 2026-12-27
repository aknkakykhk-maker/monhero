// 本体の測定用定義を手元のメモリに読み、島の4か所の仮定だけを差し込む。
// 画面やゲーム本体を起動しない。ファイル・公開の印・保存内容を変更しない。
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict');
const island = require('./island.cjs');
// 比較時だけ同じリポジトリの港の作業場所を指定できる。通常はこの枝の起点。
const root = process.env.BQ_PORT_ROOT || path.resolve(__dirname, '../../../..');
const file = path.resolve(root, 'tools/mode/beat-quest-measure.js');
const text = fs.readFileSync(file, 'utf8');
const cut = text.indexOf('const fieldOf =');
assert(cut > 0);
const originalRequire = require('node:module').createRequire(file);
function load(id) {
  if (id !== 'vm') return originalRequire(id);
  return { runInNewContext(body, globals) {
    function insert(old, next) {
      assert.equal(body.split(old).length, 2, '測定用定義の変更を要確認 ' + old);
      body = body.replace(old, () => next);
    }
    insert('({ BEAT_QUEST_RUSH,', `({
      beatQuestFarmArm, beatQuestFarmRow, beatQuestFarmForms, beatQuestFarmPick, beatQuestFarmRarity,
      beatQuestWeaponRollTier, beatQuestArmRank, beatQuestLapRound, beatQuestMatsOf, beatQuestMatsRoll,
      BEAT_QUEST_FARM_SETS, BEAT_QUEST_ARM_USABLE_RATE, beatQuestForceNeed,
      beatQuestLapStart, beatQuestLapRoll, beatQuestLapMul, beatQuestLapExp, beatQuestFarmRoll,
      beatQuestWeaponForgeCost, beatQuestWeaponForgeRate, beatQuestMonOf, beatQuestExpFade, beatQuestArmPut, beatQuestArmGrade,
      BEAT_QUEST_ARM_SHARDS, BEAT_QUEST_TRIAL_TEAM, BEAT_QUEST_ARM_GROW, BEAT_QUEST_ARM_RULE,
      BEAT_QUEST_FORCE, BEAT_QUEST_FORMULA, BEAT_QUEST_MATS, BEAT_QUEST_FARM_DROP,
      BEAT_QUEST_LAP_DROP, BEAT_QUEST_ARM_CAPS, BEAT_QUEST_FUSE_LOOT, BEAT_QUEST_RUSH,`);
    insert('const t = beatQuestFoeTechNow(st); const target', 'const t = island.rows[st.run.story] ? island.attack(st) : beatQuestFoeTechNow(st); const target');
    // 港の実装版では会心後の値が hit に分かれた。島で差し込むのは同じ一撃。
    if (body.includes('const dmg = port ? beatQuestPortDamage(st, hit, critHit) : hit;')) {
      insert('const dmg = port ? beatQuestPortDamage(st, hit, critHit) : hit;',
        'const dmg = port ? beatQuestPortDamage(st, hit, critHit) : island.strike(st, hit);');
    } else {
      insert('const dmg = crit2 && crit2.k > 0 ? Math.round(dmg0 * crit2.mul) : dmg0;',
        'const dmg = island.strike(st, crit2 && crit2.k > 0 ? Math.round(dmg0 * crit2.mul) : dmg0);');
    }
    insert('hurtOn(st.members[j]) * beatQuestArmTake', 'island.harm(st) * hurtOn(st.members[j]) * beatQuestArmTake');
    insert('if (st.armed) beatQuestArmRoundEnd(st);', 'island.beforeRecovery(st); if (st.armed) beatQuestArmRoundEnd(st);');
    return vm.runInNewContext(body, { ...globals, island });
  } };
}
// 港の計測器がある版だけ、島でも同じ20種類を使う計測用の入り口を渡す。
const view = vm.runInNewContext(text.slice(0, cut) +
  '\n({ Q, port: typeof measurePort === "function" ? measurePort : null });',
  { require: load, __dirname: path.dirname(file), console });
if (view.port) Object.defineProperty(view.Q, 'measureIsland', { value: view.port });
module.exports = view.Q;
