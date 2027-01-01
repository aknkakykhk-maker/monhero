// 撮影するページの中だけで、装備の見た目(39-beat-quest-wear*.jsx)を入れる。撮る道具(beat-quest-wear-shots.js・beat-quest-wield-shots.js --wear)が使う。
//   await wear.load(page) … 部品を流し込む(印もページの中だけで入れる) / await wear.dress(page, [['chest-mask', 'U'], …]) … 全員に同じ装備を着せる([] で外す)
//   dress を呼ばない間は、本当の装備のまま / wear.release(js) … 開いた時から入っている形にする(配る JS を書きかえる)
'use strict';
const fs = require('node:fs'), path = require('node:path');
const { transformSync } = require('@babel/core');
const DIR = process.env.WEAR_DIR || path.resolve(__dirname, '../../monster-hero/src/parts'); // WEAR_DIR … 前と後を比べる時、前の部品を置いたフォルダ(beat-quest-wear-sheet.js だけ)
const FILES = ['39-beat-quest-wear-gear.jsx', '39-beat-quest-wear.jsx', '39-beat-quest-wear-kids.jsx', '39-beat-quest-wear-kit.jsx'];
const parse = (s) => (!s || s === 'none' ? [] : s.split('+').map((v) => v.split(':')));
// まだ配信に入っていない部品だけ(入っている物は二重に入れない)
const rest = () => { const on = JSON.parse(fs.readFileSync(path.join(DIR, 'parts.json'), 'utf8')).parts.map((p) => p.file || p); return FILES.filter((f) => !on.includes(f)); };
const source = () => rest().map((f) => fs.readFileSync(path.join(DIR, f), 'utf8')).join('\n').replace('BEAT_QUEST_WEAR_ON = false', 'BEAT_QUEST_WEAR_ON = true');
const code = () => transformSync(source(), { presets: [[require.resolve('@babel/preset-react'), { runtime: 'classic' }]], configFile: false, babelrc: false }).code;
const load = async (page) => { if (rest().length) await page.addScriptTag({ content: code() }); };
// 配る JS のうち、差し込み口のある1本の終わりへ部品を足して返す(公開した時と同じ動きを、撮る間だけ作る)
const release = (js) => (rest().length && js.includes(rest().includes(FILES[1]) ? 'const BEAT_QUEST_WEAR_IN = {}' : 'const BEAT_QUEST_WEAR_KIDS = {') ? `${js}\n${code()}` : js);
// 本当に付けた形の保存。'Mocchi=cursed_mask:L+gamble_ring:R;Tiger=…'(先頭が防具・後ろ3つまでがアクセ) → { 保存キー: 値 }
const bag = (text) => {
  const all = [], members = {};
  for (const row of text.split(';')) { const [k, l] = row.split('='), ids = l.split('+').map((v, i) => { const [base, rarity = 'N'] = v.split(':'), uid = `w${k}${i}`; if (base) all.push({ uid, base, from: 'quest', rarity }); return base ? uid : null; }); members[k] = { armor: ids[0] || null, acc: [1, 2, 3].map((i) => ids[i] || null) }; }
  return { mh_beat_quest_open_bag_v2: { v: 1, items: all, mats: { shard: 10, stone: 1 } }, mh_beat_quest_open_bag_loadout_v2: { dungeon: {}, quest: {} }, mh_beat_quest_open_bag_book_v2: { seen: {} }, mh_beat_quest_open_story_equip_v1: { v: 1, importedFrom: 'bag_loadout_v2', members } };
};
const dress = (page, gear) => page.evaluate((gear) => {
  const begin = window.__wearBegin ||= BEAT_QUEST_WEAR_IN.begin; window.__wear = gear;
  BEAT_QUEST_WEAR_IN.begin = (m, equip, key) => { begin(m, equip, key); if (window.__wear.length && Object.hasOwn(BEAT_QUEST_WEAR_KIDS, m.sp)) m.worn = window.__wear; else delete m.worn; };
  beatQuestArtCache.clear(); beatQuestArtDone.clear(); BEAT_QUEST_BOUT_GEO.clear(); BEAT_QUEST_WIELD.stills.clear();
}, gear);
module.exports = { parse, load, release, bag, dress, FILES, DIR };
