// リポジトリ直下から実行。標準の60回と別の並びで、装備なしの勝率を確認する。
'use strict';
const fs = require('node:fs'), path = require('node:path');
const dir = path.resolve('tools/mode');
const { Q, prepare, fieldOf, fight, recommended } = require(path.join(dir, 'beat-quest-measure.js'));
const chapter = fs.readFileSync(path.join(dir, 'beat-quest-chapter-balance.js'), 'utf8');
const profiles = new Function('Q','recommended',chapter.slice(chapter.indexOf('const lvOf'),chapter.indexOf('const rows ='))+'return PROFILES;')(Q, recommended);
for (let no = +(process.argv[2] || 1); no <= +(process.argv[3] || 120); no++) {
  const boss = Q.beatQuestStoryBossOf(no), set = prepare({ field: fieldOf(no), ...profiles[0].make(no) });
  let wins = 0;
  for (let i = 0; i < 60; i++) {
    const r = fight(set, { boss, difficulty: 2, seed: 52500 + no * 1000 + i, mean: 0.8, story: no, notes: true });
    if (r.win) wins++;
  }
  console.log(JSON.stringify({ no, wins }));
}
