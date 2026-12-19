// 見比べるための物差し。リポジトリの直下で、選んだ案と measure.patch を当ててから実行。
'use strict';
const fs = require('node:fs'), { createRequire } = require('node:module'), path = require('node:path');
const dir = path.resolve('tools/mode'), file = path.join(dir, 'beat-quest-measure.js');
const source = fs.readFileSync(file, 'utf8'), chapter = fs.readFileSync(path.join(dir, 'beat-quest-chapter-balance.js'), 'utf8');
const mod = {};
new Function('require', '__dirname', 'module', source.replace('({ BEAT_QUEST_DEFAULT_PARTY,', '({ beatQuestDefFrac, beatQuestAdventureDefense, BEAT_QUEST_DEFAULT_PARTY,'))(createRequire(file), dir, mod);
const { Q, recommended, prepare } = mod.exports;
const profiles = new Function('Q','recommended', chapter.slice(chapter.indexOf('const lvOf'), chapter.indexOf('const rows =')) + 'return PROFILES;')(Q, recommended);
const compare = new Function('Q', source.slice(source.indexOf('const notesPerf'),source.indexOf('const fight =')) + `
  return (set, i) => {
    const seed = 92000 + i, rng = Q.beatQuestRng(seed * 7919 + 13), draw = Q.beatQuestRng(seed ^ 0x941c);
    const boss = { ...Q.beatQuestStoryBossOf(30), hp: 1e6, atk: 0.01, speed: 1, adventureTaken: 1 };
    let st = Q.beatQuestTurnStart({ ...set, boss, tier: 2, progression: true });
    st.run = { story: 30, step: 2 };
    for (let n = 0; n < 8; n++) {
      const now = Q.beatQuestTurnNow(st), rate = 0.8 + (rng() - 0.5) * 0.16;
      const m = now.who === 'ally' ? st.members[now.i] : null, id = m ? choose(m, rate, 'smart', false) : null;
      const tech = m ? Q.beatQuestTechById(m.sp, id, m) : null;
      st = Q.beatQuestTurnApply(st, notesPerf(rate, m, tech, draw), id);
    }
    return st.dealt;
  }`)(Q);
for (let no = 1; no <= 120; no++) {
  const opts = profiles[1].make(no), set = prepare(opts);
  const attack = Math.round(Array.from({ length: 60 }, (_,i) => compare(set, i)).reduce((a,b) => a+b) / 60);
  const b = Q.beatQuestStoryBossOf(no), f = Q.beatQuestFoeStats(b, 2), g = Q.beatQuestAdventureDefense(f);
  const health = Math.round(f.hpMax / (b.adventureTaken || 1) * (0.5 / Q.beatQuestDefFrac(g,'pow') + 0.5 / Q.beatQuestDefFrac(g,'wise')));
  console.log(JSON.stringify({ no, attack, health, tier: opts.tier || 0, lv: opts.lv, plus: opts.plus || 0, b }));
}
