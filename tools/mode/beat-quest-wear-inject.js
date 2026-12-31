// 撮影するページの中だけで、装備の見た目(39-beat-quest-wear*.jsx)を入れる。撮る道具(beat-quest-wear-shots.js・beat-quest-wield-shots.js --wear)が使う。
//   await wear.load(page) … 部品を流し込む(印もページの中だけで入れる) / await wear.dress(page, [['chest-mask', 'U'], …]) … 全員に同じ装備を着せる([] で外す)
//   dress を呼ばない間は、本当の装備のまま
'use strict';
const fs = require('node:fs'), path = require('node:path');
const { transformSync } = require('@babel/core');
const DIR = path.resolve(__dirname, '../../monster-hero/src/parts');
const FILES = ['39-beat-quest-wear-gear.jsx', '39-beat-quest-wear.jsx', '39-beat-quest-wear-kit.jsx'];
const parse = (s) => (!s || s === 'none' ? [] : s.split('+').map((v) => v.split(':')));
const source = () => FILES.map((f) => fs.readFileSync(path.join(DIR, f), 'utf8')).join('\n').replace('BEAT_QUEST_WEAR_ON = false', 'BEAT_QUEST_WEAR_ON = true');
const load = async (page) => {
  await page.addScriptTag({ content: transformSync(source(), { presets: [[require.resolve('@babel/preset-react'), { runtime: 'classic' }]], configFile: false, babelrc: false }).code });
  await page.evaluate(() => { const own = beatQuestWearOf; window.__wearOwn = own; });
};
const dress = (page, gear) => page.evaluate((gear) => {
  const begin = window.__wearBegin ||= BEAT_QUEST_WEAR_IN.begin; window.__wear = gear;
  BEAT_QUEST_WEAR_IN.begin = (m, equip, key) => { begin(m, equip, key); if (window.__wear.length && Object.hasOwn(BEAT_QUEST_WEAR_KIDS, m.sp)) m.worn = window.__wear; else delete m.worn; };
  beatQuestArtCache.clear(); beatQuestArtDone.clear(); BEAT_QUEST_BOUT_GEO.clear(); BEAT_QUEST_WIELD.stills.clear();
}, gear);
module.exports = { parse, load, dress, FILES, DIR };
