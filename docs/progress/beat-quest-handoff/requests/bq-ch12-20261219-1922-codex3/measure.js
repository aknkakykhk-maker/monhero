// 第12章と第11章を同じ隊で測る。リポジトリ直下から実行。結果は1行ずつのJSON。
// 例 node 置き場所/measure.js 101 120
// 例 node 置き場所/measure.js train
// 例 node 置き場所/measure.js keep
'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const dir = path.resolve('tools/mode');
const { Q, prepare, fieldOf, fight, recommended } = require(path.join(dir, 'beat-quest-measure.js'));
const chapter = fs.readFileSync(path.join(dir, 'beat-quest-chapter-balance.js'), 'utf8');
const profiles = new Function('Q', 'recommended', chapter.slice(chapter.indexOf('const lvOf'), chapter.indexOf('const rows =')) + 'return PROFILES;')(Q, recommended);
const run = (team, target, rate, init, runs) => {
  const per = [], ended = {};
  let wins = 0, reached = 0, total = 0, boss = 0;
  for (let i = 0; i < runs; i++) {
    const r = fight(team, { ...target, difficulty: 2, seed: init + i, mean: rate / 100, notes: true });
    if (r.reached) reached++;
    if (!r.win) { ended[r.reason] = (ended[r.reason] || 0) + 1; continue; }
    const parts = target.train ? 1 : target.story === 120 ? 5 : 3;
    assert.equal(r.per.length, parts);
    assert.equal(r.turns, r.per.reduce((s,n) => s+n,0));
    assert.equal(r.bossTurns, r.per.slice(target.train ? 0 : 2).reduce((s,n) => s+n,0));
    wins++; total += r.turns; boss += r.bossTurns;
    r.per.forEach((v, j) => { per[j] = (per[j] || 0) + v; });
  }
  return { rate, runs, wins, reached, ended, total, boss, per };
};
const story = (n) => {
  const boss = Q.beatQuestStoryBossOf(n), opt = profiles[1].make(n);
  const team = prepare({ field: fieldOf(n), ...opt });
  const bare = prepare({ field: fieldOf(n), ...profiles[0].make(n) });
  const kinds = {}, first = new Set();
  let noise = 0;
  for (let seed = 1; seed <= 400; seed++) {
    const foes = Q.beatQuestRunPlan({ party: team.party, boss, seed });
    assert.equal(foes.length, 3);
    assert.equal(foes[0].kind, 'minion'); first.add(foes[0].hp);
    assert.equal(foes[2].kind, 'boss'); assert.equal(foes[2].lv, n); assert.equal(foes[2].hp, boss.hp);
    if (n === 120) {
      assert.equal(foes[2].phases.length, 3);
      assert.equal(boss.name, 'ムー');
      assert.equal(foes[2].name, 'ムー');
      assert.deepEqual(Array.from(foes[2].phases, p=>p.name), ['ムー','ムー','ムー']);
      assert.deepEqual(Array.from(foes[2].phases, p=>p.look), ['BqMoo','BqAwakeMoo','BqFadingMoo']);
      assert.deepEqual(Array.from(foes[2].phases, p=>p.hp), [88500,88750,88750]);
      assert.equal(foes[2].phases.reduce((s,v) => s+v.hp, 0), boss.hp);
    }
    const k = foes[1].kind;
    kinds[k] = (kinds[k] || 0) + 1;
    noise += foes.slice(0,2).filter(x => x.sp === 'BqNoise').length;
  }
  assert.equal(first.size, 1); assert(noise > 0);
  assert.deepEqual(Object.keys(kinds).sort(), ['elite','mimic','minion']);
  const grade = [60,80,100].map(pct => run(team, { story:n, boss }, pct, 52000+n*1000, 60));
  const none = [52000,52500].map(k => run(bare, { story:n, boss }, 80, k+n*1000, 60));
  return { n, opt, boss, first: [...first][0], kinds, noise, grade, none };
};
const train = (spot) => {
  const n = spot.after + 1, opt = profiles[1].make(n);
  const team = prepare({ field: fieldOf(n), ...opt });
  assert.equal(Q.beatQuestTrainLevels({cleared:[spot.after-1]}, spot).length,0);
  const levels = Q.beatQuestTrainLevels({cleared:[spot.after]}, spot);
  assert.equal(levels.length, 9);
  let prev = {hp:0,atk:0};
  for (const lv of levels) {
    const lord = Q.beatQuestTrainLord(spot,lv);
    assert.equal(lord.lv, lv); assert(lord.hp>prev.hp && lord.atk>prev.atk);
    assert.equal(lord.phases, undefined);
    prev = lord;
    const grade = [60,80,100].map(pct => run(team, {train:spot,trainLv:lv}, pct, 1, 30));
    console.log(JSON.stringify({ n, opt, spot, lord, grade }));
  }
};
if (process.argv[2] === 'keep') {
  // 隊のLvは標準と同じ。装備だけ第110話の標準に固定する。
  for (let n=111;n<=120;n++) {
    const opt = { ...profiles[1].make(110), lv:profiles[1].make(n).lv };
    const boss = Q.beatQuestStoryBossOf(n), team = prepare({field:fieldOf(n),...opt});
    const grade = [60,80,100].map(pct=>run(team, {story:n,boss}, pct, 52000+n*1000, 60));
    console.log(JSON.stringify({ n, opt, grade }));
  }
} else if (process.argv[2] === 'train') {
  const spots = Q.BEAT_QUEST_TRAIN_SPOTS[12];
  assert.equal(spots.length,4);
  spots.forEach(train);
} else {
  for (let n=Number(process.argv[2] || 101); n<=Number(process.argv[3] || 120); n++) console.log(JSON.stringify(story(n)));
}
