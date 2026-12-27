// 港で7本を受け取ると「まだ持っていない種類」も変わる。武器くじの式は測定器から再利用。
'use strict';
const vm = require('node:vm'), assert = require('node:assert/strict');
const Q = require('./engine.cjs');
const gifts = { 11: 'dagger', 12: 'chakram', 13: 'claw', 14: 'tome', 15: 'stick', 16: 'bow', 18: 'staff' };
const all = Object.values(Q.BEAT_QUEST_FARM_SETS).flat();
assert.equal(new Set(all).size, 20);
const pair = no => {
  const i = (no - 1) % 10;
  return i < 3 ? ['grass', 'note'] : i < 6 ? ['straw', 'vane'] : ['stone', i === 9 ? 'rock' : 'skin'];
};
const hasPort = !!Q.beatQuestMatsOf('',20);
if (hasPort) for (let no=11; no<=20; no++) {
  assert.deepEqual(Array.from(Q.beatQuestArmGiftsOf(no), g => [g[0],g[2]]), gifts[no] ? [[gifts[no],'before']] : []);
  assert.deepEqual(Array.from(Q.beatQuestMatsOf('',no)),pair(no));
}
function drops(updated) {
  // 第1章は起点、11話以降は全20種。旧稿の照合は19種で、港の素材を外で数えた当時の順番。
  const beatQuestFarmForms = (spot,no) => updated && !spot && no>=11 ? all : Q.beatQuestFarmForms(spot,no);
  const beatQuestMatsRoll = (spot,no,small,boss,rnd) => {
    if (!updated) return {};
    if (hasPort && no<=20) return Q.beatQuestMatsRoll(spot,no,small,boss,rnd);
    const [a,b]=pair(no);
    return { [a]: Q.beatQuestLapRound(small,rnd), [b]: Q.beatQuestLapRound(boss,rnd) };
  };
  return vm.runInNewContext(`
    const beatQuestFarmArm = ${Q.beatQuestFarmArm};
    ({ story: ${Q.beatQuestFarmRoll}, lap: ${Q.beatQuestLapRoll} })
  `,{...Q,beatQuestFarmForms,beatQuestMatsRoll});
}
module.exports = { gifts, pair, hasPort, all, port: drops(true), earlier: drops(false) };
