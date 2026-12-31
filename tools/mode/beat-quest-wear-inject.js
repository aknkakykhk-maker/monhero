// 撮影するページの中だけで、装備の見た目(39-beat-quest-wear.jsx)を入れる。撮る道具(beat-quest-wear-shots.js・beat-quest-wield-shots.js --wear)が使う。
//   await wear.load(page) … 部品を流し込む / await wear.dress(page, [['chest-mask', 'U'], …], 種族) … 全員に同じ装備を着せる([] で外す)
'use strict';
const fs = require('node:fs'), path = require('node:path');
const FILE = path.resolve(__dirname, '../../monster-hero/src/parts/39-beat-quest-wear.jsx');
const parse = (s) => (!s || s === 'none' ? [] : s.split('+').map((v) => v.split(':')));
const load = async (page) => {
  await page.addScriptTag({ content: fs.readFileSync(FILE, 'utf8').replace('BEAT_QUEST_WEAR_ON = false', 'BEAT_QUEST_WEAR_ON = true') });
  await page.evaluate(() => {
    BEAT_QUEST_WEAR.of = BEAT_QUEST_WEAR.still = () => window.__wear || null;
  });
};
const dress = (page, gear, sp) => page.evaluate(async ([gear, sp]) => {
  const pic = async (src) => { const im = new Image(); im.src = src; await im.decode(); return im; }, W = { gear: {}, ranks: {} };
  for (const [n, r] of gear) { W.gear[n] = await pic(`images/beat-quest-armor/${n}-${r}.webp`); W.ranks[n] = r; }
  W.base = await msxFxLoadImg(msaStandSrc(sp)); window.__wear = gear.length ? W : null;
  beatQuestArtCache.clear(); beatQuestArtDone.clear(); BEAT_QUEST_BOUT_GEO.clear(); BEAT_QUEST_WIELD.stills.clear();
}, [gear, sp]);
module.exports = { parse, load, dress };
