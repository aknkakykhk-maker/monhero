// 使い方（リポジトリ直下で） node <このファイルのパス>
// Cの復活検査に、第120話の3つの姿と表示名を確かめる検査を追加。
// 第120話の復活候補を適用した編集元で、山場の勝敗・報酬を比較する。保存・通信なし。
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const { Q, prepare, fight } = require(path.resolve('tools/mode/beat-quest-measure.js'));
const { party, equip } = prepare({ lv: 35, tier: 10, plus: 14, armor: 'r10' });
// 試験専用の異なる3名でも姿に応じて表示が変わることを確かめる。実際の第120話の表示名は下で検査。
const phases = [
  { hp: 41000, name: '試験1', look: 'BqMoo' },
  { hp: 41000, name: '試験2', look: 'BqAwakeMoo' },
  { hp: 41500, name: '試験3', look: 'BqFadingMoo' },
];
const full = { ...Q.beatQuestStoryBossOf(70), id: 'bq_story_120', lv: 120, sp: 'Iblis',
  name: phases[0].name, hp: 123500, atk: 2.8, speed: 175, songId: 'nothing_without_you', adventureTaken: 4.82,
  crowd: { hp: 20986, atk: 1.54 }, phases };
const sample = (boss, seed, direct, lose = -1) => {
  const tier = 2;
  const plan = Q.beatQuestRunPlan({ party, boss, seed });
  assert.equal(plan.length, 3);
  const foe = plan.at(-1);
  let battle;
  if (direct) {
    battle = Q.beatQuestTurnStart({ party, boss: foe, tier, equip, progression: true });
    battle.run = { step: 0, foes: [foe], exp: 0, bossDealt: 0, ended: false, gained: 0, seed, replayPlan: plan };
  } else battle = Q.beatQuestRunStart({ party, boss, tier, equip, seed, progression: true });
  Object.assign(battle.run, { story: 120, ch: 12 });
  let count = 0;
  const drops = [];
  const parts = boss.phases || [boss];
  const attack = (rate) => ({ k: 'ally', rate });
  const hits = [attack(75), attack(80), { k: 'heal', onAttack: true, rate: 97 }];
  for (let i = 0; i < 5; i++) {
    const mountain = battle.foe.kind === 'boss';
    const no = count;
    const loss = mountain && no === lose;
    const revive = mountain && !loss && no + 1 < parts.length;
    if (mountain) {
      assert.equal(battle.run.step, direct ? 0 : 2);
      assert.equal(battle.foe.name, parts[no].name);
      assert.equal(battle.foe.hpMax, parts[no].hp);
      if (parts[no].look) assert.equal(battle.foe.look, parts[no].look);
      assert.equal(battle.foe.phase, boss.phases ? no : undefined);
      count++;
    }
    const before = battle.run.exp;
    battle.log = mountain ? (boss.phases ? [hits[no]] : hits) : [attack(80)];
    battle.over = loss ? 'lose' : 'win';
    battle.dealt = mountain ? parts[no].hp : 0;
    battle.members[0].hp = 0;
    battle = Q.beatQuestRunSettle(battle);
    assert.equal(Q.beatQuestRunSettle(battle), battle);
    const run = battle.run;
    if (revive) {
      assert.equal(run.nextPhase, no + 1);
      assert.equal(run.ended, false);
      assert.equal(run.gained, 0);
      assert.equal(run.exp, before);
      assert.equal(run.drop.length, 0);
      assert.equal(run.replayDrops, undefined);
    }
    if (run.drop.length) drops.push(run.replayDrops || run.drop);
    if (run.ended) {
      assert(mountain);
      assert.equal(Q.beatQuestRunNext(battle, party, equip), battle);
      assert.equal(count, lose < 0 ? parts.length : lose + 1);
      if (loss) assert.equal(run.gained, 0);
      return { drops: JSON.stringify(drops), exp: run.exp, dealt: run.bossDealt };
    }
    battle = Q.beatQuestRunNext(battle, party, equip);
    assert.equal(battle.members[0].hp, Math.round(battle.members[0].hpMax * 0.25));
  }
  assert.fail('山場が終わらない');
};
const one = { ...full, phases: undefined };
for (const direct of [true, false]) for (const seed of [70, 109, 833, 4592]) {
  const win = sample(full, seed, direct);
  const control = sample(one, seed, direct);
  assert.equal(win.dealt, full.hp);
  assert.equal(win.exp, control.exp);
  assert.equal(win.drops, control.drops);
  const loss = sample(one, seed, direct, 0);
  for (const at of [0,1,2]) {
    const answer = sample(full, seed, direct, at);
    assert.equal(answer.dealt, phases.slice(0, at + 1).reduce((n, p) => n + p.hp, 0));
    assert.equal(answer.exp, loss.exp);
    assert.equal(answer.drops, loss.drops);
  }
}
for (const boss of [{ ...full, id: 'bq_story_119' }, { ...full, hp: 9999 }, { ...full, phases: [null, null, null] }]) {
  assert.equal(Q.beatQuestRunPlan({ party, boss, seed: 70 }).at(-1).phases, undefined);
}
const candidate = Q.beatQuestStoryBossOf(120);
{
  assert.equal(candidate?.id, 'bq_story_120');
  assert.equal(candidate.sp, 'Iblis');
  assert.equal(candidate.phases?.length, 3);
  assert.equal(candidate.name, 'ムー');
  assert.deepEqual(Array.from(candidate.phases, p => p.name), ['ムー', 'ムー', 'ムー']);
  assert.deepEqual(Array.from(candidate.phases, p => p.hp), [88500, 88750, 88750]);
  assert.equal(candidate.hp, 266000);
  assert.equal(candidate.phases[1].hp, candidate.phases[2].hp);
  assert.deepEqual(Array.from(candidate.phases, p => p.look), ['BqMoo', 'BqAwakeMoo', 'BqFadingMoo']);
  assert.equal(candidate.phases.reduce((v,p) => v + p.hp, 0), candidate.hp);
  for (const direct of [true, false]) {
    const win = sample(candidate, 720, direct);
    assert.equal(win.dealt, candidate.hp);
    const control = sample({ ...candidate, phases: undefined }, 720, direct);
    assert.equal(win.exp, control.exp);
    assert.equal(win.drops, control.drops);
  }
}
const active = candidate?.phases ? candidate : full;
const sim = fight({ party, equip }, { boss: active, difficulty: 2, seed: 172000, mean: 1, story: 120, notes: true });
assert.equal(sim.win, true);
assert.equal(sim.per.length, 5);
assert(sim.per.every(n => n > 0));
console.log('第120話の復活の検査 OK。通常・山場から再戦、勝利・各姿での敗北、25%回復、経験値・落とし物・累計ダメージ、他話と不正な入力、実際の計算による5戦', sim.per);
const fs = require('node:fs');
const part = file => fs.readFileSync('monster-hero/src/parts/' + file + '.jsx', 'utf8');
const battle = part('39-beat-quest-battle');
const turn = part('39-beat-quest-turn');
for (const p of candidate.phases) assert(turn.includes("id: '" + p.look + "', name: 'ムー'"));
for (const line of ['ムー「この歌だけは、終わらせぬ。」', 'ムー「消えるな……！」', 'みゅあ「むー♪ ……聞こえる？」', 'ムー「……止まれっ……！」', 'みゅあ「お父さん、こっちだよ。」']) {
  assert(battle.includes(line));
}
for (const label of ['{b.foe.name}</b>', '対象：{b.foe.name}', '${b.foe.name}の「', '${b.foe.name} 撃破!', '${b.foe.name}に逃げられた']) assert(battle.includes(label));
const data = fs.readFileSync('monster-hero/data/assistants.js', 'utf8');
const chapter = data.match(/\/\/ <beat-quest-story-ch12>([\s\S]+?)\/\/ <\/beat-quest-story-ch12>/);
assert(chapter);
for (const speaker of ['npc_mu', 'npc_mu_revealed', 'npc_mu_home']) {
  assert(data.includes("id: '" + speaker + "', name: 'ムー'"));
  assert(chapter[1].includes('who:"' + speaker + '"'));
}
assert(chapter[1].includes('金色の毛が逆立ち、ムーが起き上がる。'));
assert.doesNotMatch(chapter[1] + battle, /魔王ムー|覚醒ムー|ほどけるムー/);
console.log('第120話の選択、戦闘、2回の復活、結果、回想では3つの姿とも表示名はムー');
