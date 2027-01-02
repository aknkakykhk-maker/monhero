#!/usr/bin/env node
// ビートクエストのクリア済み再戦、山場の強さ、経験値、落とし物を検査する。
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const root = path.resolve(__dirname, '../..');
const part = (name) => fs.readFileSync(path.join(root, 'monster-hero/src/parts', name + '.jsx'), 'utf8');
const screen = part('80-screen-rhythm-quest'), turn = part('39-beat-quest-turn');
const { Q, prepare } = require('./beat-quest-measure');
const a = screen.indexOf('const beatQuestStoryCanSkip'), b = screen.indexOf('const useBeatQuestStartFail', a); // 知らせを出す関数(beatQuestStartFail)まで。その先は画面の部品
const da = turn.indexOf('const beatQuestRunDropGuard'), db = turn.indexOf('// 戦いが決まったとき:', da);
const sa = screen.indexOf('const BEAT_QUEST_SURE_TRIES'), sb = screen.indexOf('const BEAT_QUEST_NEXT_LOST', sa); // 断られた更新のやり直し(beatQuestSure)も本物を使う
assert(a >= 0 && b > a && da >= 0 && db > da && sa >= 0 && sb > sa);
const party = prepare({ lv: 5, noWeapon: true });
let p = { cleared: [1, 2, 4, 12, 20], started: [2, 4] }, battle = null, seen = 0, joins = [], late = [], asked = [];
const early = []; // 先読みを頼まれた時に、お話を何本流し終えていたか
let refuse = 0, tries = 0; // 更新を断る回数・更新を頼まれた回数
const box = {
  setTimeout,
  beatQuestStoryBossOf: Q.beatQuestStoryBossOf, beatQuestRunPlan: Q.beatQuestRunPlan,
  beatQuestTurnStart: Q.beatQuestTurnStart, beatQuestRunStart: Q.beatQuestRunStart,
  beatQuestStoryLoad: async () => p, beatQuestStoryAt: (no) => ({ ch: { chapter: no > 10 ? 2 : 1 } }),
  beatQuestFieldParty: () => party.party, beatQuestEquipOf: () => party.equip,
  beatQuestArmGiftLate: async () => false, // あとで渡す武器は beat-quest-arm-gift-check.js が見る。ここでは渡す物が無い端末として回す
  beatQuestCut: (_opt, swap) => swap(), beatQuestCutHold: () => {}, beatQuestCutSeLoad: () => {}, // 切り替えの演出(39-beat-quest-cut.jsx)は画面が要る。ここでは、画面を替える仕事だけを通す
  beatQuestStoryFightBegin: Q.beatQuestStoryFightBegin,
  beatQuestLessonBegin: (b) => b, // 第1話の3戦の教え方(敵のライフと EX の始まり)。beat-quest-ep1-lesson-check.js が見る
  beatQuestStarterJoinFor: () => joins, beatQuestStoryMark: async () => p, beatQuestStoryIdOf: () => '',
  beatQuestSongEarly: () => { early.push(seen); }, // 最初の演奏の曲の先読み。中身は曲のくじの検査が見る。ここではお話の前に頼まれる事だけ見る
  beatQuestPlayStory: (_id, done) => { seen++; done(); },
  beatQuestLookDue: ({ before }) => (before ? late : []), beatQuestLookAskStory: (sps, _k, done) => { asked.push(...sps); late = []; done(); }, // 名前と色をまだ聞いていない子(39-beat-quest-starter.jsx)
  BEAT_QUEST_STORE: { get: () => ({ starter: { pick: 'Mocchi' }, battle }), update: async (fn) => { tries++; if (refuse > 0) { refuse--; return false; } const r = fn({ starter: { pick: 'Mocchi' }, battle }); if (!r) return false; battle = r.battle; return true; } },
};
const q = vm.runInNewContext(screen.slice(sa,sb) + '\n' + screen.slice(a,b) + '\n' + turn.slice(da,db) + '\n({ beatQuestStoryCanSkip, beatQuestStoryEndingFirst, beatQuestResultFoeCount, beatQuestStoryBegin, beatQuestRunDropGuard, beatQuestRunDropDone })', box);
const body = (v) => JSON.parse(JSON.stringify(v));
(async () => {
  assert(!q.beatQuestStoryCanSkip(p, 1, null));
  assert.equal(await q.beatQuestStoryBegin(3, 2, true), false); assert.equal(battle, null);
  joins = ['Tiger']; assert.equal(await q.beatQuestStoryBegin(2, 2, true), false); joins = [];
  assert(await q.beatQuestStoryBegin(2, 2, true));
  // 名前と色を聞く前に閉じた子がいれば、話を始める前に1回だけ聞く。山場だけの再戦では聞かない
  battle = null; late = ['Mocchi']; assert(await q.beatQuestStoryBegin(2, 2, true)); assert.deepEqual(asked, [], '再戦では聞かない');
  battle = null; assert(await q.beatQuestStoryBegin(3, 2)); for (let i = 0; i < 5; i++) await new Promise((r) => setImmediate(r)); assert.deepEqual(asked, ['Mocchi'], '1回だけ聞く'); assert(battle, '聞いた後に戦いが始まる'); battle = null; seen = 0;
  let count = 0, checkedGroups = 0;
  for (const no of [2, 4, 12, 20]) for (const tier of [1, 2, 3, 4, 5]) for (const rate of [50, 60, 70, 80, 95, 100]) {
    battle = null;
    assert(await q.beatQuestStoryBegin(no, tier, true));
    assert.equal(await q.beatQuestStoryBegin(no, tier, true), false);
    const boss = Q.beatQuestStoryBossOf(no), plan = Q.beatQuestRunPlan({ party: party.party, boss, seed: battle.run.seed });
    assert.equal(battle.run.foes.length, 1);
    assert.deepEqual(body(battle.run.foes[0]), body(plan[2]));
    const w = { ...battle, over: 'win', dealt: 300, log: [{ k: 'ally', rate }] };
    const got = Q.beatQuestRunSettle(w);
    const ref = plan.map((foe, step) => Q.beatQuestRunSettle({ ...w, foe, run: { ...w.run, replayPlan: undefined, foes: plan, step } }).run);
    assert.equal(got.run.exp, ref.reduce((sum, v) => sum + v.gained, 0));
    assert.equal(got.run.bossDealt, 300); assert.equal(got.run.ended, true);
    assert.strictEqual(Q.beatQuestRunSettle(got), got);
    const groups = ref.filter(x => x.drop.length);
    if (groups.length) assert.deepEqual(body(got.run.drop), body(groups[0].drop));
    if (groups.length > 1) {
      let drop = got.run;
      assert.equal(drop.replayDrops.length, groups.length);
      for (let i = 0; i < groups.length; i++) {
        assert(q.beatQuestRunDropGuard(drop, i, drop.seed));
        assert(!q.beatQuestRunDropGuard(drop, i + 1, drop.seed));
        assert(!q.beatQuestRunDropGuard(drop, i, (drop.seed + 1) >>> 0));
        assert.deepEqual(body(drop.drop), body(groups[i].drop));
        assert.deepEqual(body(drop.armorOffers || []), body(groups[i].armorOffers || []));
        drop = q.beatQuestRunDropDone(drop, i % 2 ? 'skip' : drop.drop[0]); checkedGroups++;
      }
      assert(drop.dropTaken);
    }
    const lose = Q.beatQuestRunSettle({ ...w, over: 'lose' });
    assert.equal(lose.run.gained, 0); assert(!lose.run.replayDrops);
    count++;
  }
  assert(checkedGroups > 0, '報酬ありの組でも検査する');
  assert.equal(seen, 0);
  // 勝敗後の再戦。未受取中の上書き・二重出発を許さない。
  for (const over of ['win','lose']) {
    battle = { over, run: { story: 4, ended: true, drop: ['a'] } };
    assert.equal(await q.beatQuestStoryBegin(4, 2, false, battle), false);
    const prev = { ...battle, run: { ...battle.run, dropTaken: 'a' } };
    battle = prev;
    assert(await q.beatQuestStoryBegin(4, 2, false, prev));
    assert.equal(battle.run.foes.length, 1);
    assert.equal(await q.beatQuestStoryBegin(4, 2, false, prev), false);
  }
  const fresh = { over: 'lose', run: { story: 3, ended: true } };
  battle = fresh;
  assert(await q.beatQuestStoryBegin(3, 2, false, fresh));
  assert.equal(battle.run.foes.length, 3);
  // もう一度戦う・仲間の加入
  for (const saves of [false, true]) {
    const short = { over: 'lose', run: { story: 3, ended: true } }; battle = short; joins = ['Tiger'];
    box.beatQuestStarterJoinSave = async (l) => { assert.deepEqual(body(l), ['Tiger']); if (saves) joins = []; return saves; };
    assert.equal(await q.beatQuestStoryBegin(3, 2, false, short), saves); assert.equal(battle === short, !saves);
  }
  joins = [];
  battle = null;
  assert(await q.beatQuestStoryBegin(4, 2, false, null, true));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(seen, 1); assert.equal(battle.run.foes.length, 3); assert.equal(early[early.length - 1], 0, '最初の演奏の曲は、お話を流す前に頼む');
  // 初勝利の進行印は結果画面を閉じる前に書かれる。書いた直後でも再戦で終幕を飛ばせないこと。
  battle = null;
  p = { started: [3], cleared: [1, 2] };
  assert(await q.beatQuestStoryBegin(3, 2));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(battle.run.firstClear, true);
  for (const over of ['win','lose']) {
    const ended = { ...battle, over, run: { ...battle.run, ended: true } };
    assert.equal(q.beatQuestStoryEndingFirst(ended), over === 'win');
    if (over === 'win') {
      p.cleared.push(3); battle = ended;
      assert.equal(await q.beatQuestStoryBegin(3, 2, false, ended), false);
      assert.strictEqual(battle, ended);
    } else {
      // 負けた後の「もう一度戦う」: まだ終えていない話なので、最初の手下戦から・初めての印も付く
      p = { started: [3], cleared: [1, 2] }; battle = ended;
      assert(await q.beatQuestStoryBegin(3, 2, false, ended));
      assert.equal(battle.run.firstClear, true); assert.equal(battle.run.step, 0); assert.equal(battle.run.foes.length, 3);
    }
  }
  battle = null; p = { started: [3], cleared: [1, 2, 3] };
  // 保存が一時的に断られた時は、やり直して始まる。「できない」と答えた時(戦いの途中など)は、やり直さない
  refuse = 1; tries = 0; assert(await q.beatQuestStoryBegin(2, 2, true)); assert(battle && tries === 2, `1回断られても始まる(${tries}回)`);
  tries = 0; assert.equal(await q.beatQuestStoryBegin(2, 2, true), false); assert.equal(tries, 1, 'できない時は、1回でやめる'); battle = null;
  assert(await q.beatQuestStoryBegin(3, 2, true));
  assert.equal(battle.run.firstClear, false);
  for (const step of [0,1,2]) for (const won of [false,true]) {
    assert.deepEqual(body(q.beatQuestResultFoeCount({story:3,step,foes:[1,2,3]}, won)), {total:3,down:step+Number(won)});
    assert.deepEqual(body(q.beatQuestResultFoeCount({story:3,step:0,foes:[3],replayPlan:[1,2,3]}, won)), {total:3,down:won?3:0});
    assert.deepEqual(body(q.beatQuestResultFoeCount({train:'test',step:0,foes:[1]}, won)), {total:1,down:Number(won)});
  }
  console.log(`${count}条件: 山場・経験値・負けの報酬、落とし物${checkedGroups}組、初回保護と再戦が一致`);
})().catch(e => { console.error(e); process.exitCode = 1; });
