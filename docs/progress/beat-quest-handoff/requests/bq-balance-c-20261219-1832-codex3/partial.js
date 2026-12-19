// 第12章。成績と仲間の育ちを固定し、武器と防具の有無だけを変える。
// リポジトリ直下で C.patch と前回の measure.patch を当ててから実行。
'use strict';
const fs = require('node:fs'), path = require('node:path');
const dir = path.resolve('tools/mode');
const { Q, prepare, fieldOf, fight, recommended } = require(path.join(dir, 'beat-quest-measure.js'));
const chapter = fs.readFileSync(path.join(dir, 'beat-quest-chapter-balance.js'), 'utf8');
const profiles = new Function('Q','recommended',chapter.slice(chapter.indexOf('const lvOf'), chapter.indexOf('const rows ='))+'return PROFILES;')(Q, recommended);
for (let no = 111; no <= 120; no++) {
  const boss = Q.beatQuestStoryBossOf(no), normal = profiles[1].make(no);
  for (const [key, opts] of [['weapon', { ...normal, armor: 'none' }], ['armor', { ...normal, noWeapon: true }]]) {
    const set = prepare({ field: fieldOf(no), ...opts });
    let wins = 0, turns = 0;
    for (let i = 0; i < 60; i++) {
      const r = fight(set, { boss, difficulty: 2, seed: 52000 + no * 1000 + i, mean: 0.8, story: no, notes: true });
      if (r.win) { wins++; turns += r.bossTurns; }
    }
    console.log(JSON.stringify({ no, key, wins, turns }));
  }
}
