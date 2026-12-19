'use strict';
// node gear-ui-check.cjs [balance.csv]。JSXはメモリ上で読み、端末の保存や配信用ファイルは変更しない。
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict');
const React = require('react'), { renderToStaticMarkup } = require('react-dom/server');
const { transformSync } = require('@babel/core');
const csv = process.argv[2] || 'balance.csv';
const root = path.join(process.env.SRC || process.cwd(), 'monster-hero');
const read = (name) => fs.readFileSync(path.join(root, 'src/parts/39-beat-' + name + '.jsx'), 'utf8');
const ui = transformSync(read('quest-gear-ui'), {
  babelrc: false, configFile: false, plugins: [require('@babel/plugin-transform-react-jsx')],
}).code;
// 装備詳細・札・画像・効果の計算は実物を使い、外側のシートと架空の隊員だけ用意する。
const button = ({ children }) => React.createElement('button', {}, children);
const ctx = {
  React, ModalSheetButton: button, ChipButton: button,
  ModalSheet: ({ children, footer }) => React.createElement('div', {}, children, footer),
  beatQuestWornLoadout: (st) => st.loadout, beatQuestMemberKey: () => 'm',
  beatQuestMemberStats: () => ({ lv: 1, hp: 20, atk: 8, def: 4, speed: 4 }),
};
const q = vm.runInNewContext([
  read('quest-turn'), read('quest-weapon'), read('gear-common'), ui,
  '({ bqgAssistCaption, bqgArmorArt, BeatQuestGearDetail, bqgCmp, bqgOwnerKey, BEAT_QUEST_ASSIST_GEAR_BASES })',
].join('\n'), ctx);
const detail = (it, story) => {
  const m = { name: 'モチ', sp: 'Mocchi' };
  const st = { party: { members: [m] }, gear: { items: [it] }, loadout: {} };
  const storyLayout = story ? { active: true, record: { members: {} } } : null;
  return renderToStaticMarkup(React.createElement(q.BeatQuestGearDetail, { it, st, m, storyLayout }));
};
const [cols, ...lines] = fs.readFileSync(csv, 'utf8').trim().split(/\r?\n/).map(s => s.split(','));
const names = { aid: 'みゅあのひと息', reboot: '再起動', copy: 'お試しコピー', guard: '音でひきつける', watch: 'みんなの見守り', cheer: '応援の追い拍' };
const roman = ' ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ';
const images = new Set(), checked = new Set();
let early = 0;
for (const b of q.BEAT_QUEST_ASSIST_GEAR_BASES) {
  assert.equal(q.bqgArmorArt(b.id), q.bqgArmorArt(b.id, b.start));
  for (let rank = 1; rank < b.start; rank++) {
    assert.equal(q.bqgArmorArt(b.id, rank), '');
    assert.equal(q.bqgAssistCaption({ base: b.id, armorTier: rank }), null);
    early++;
  }
}
for (const line of lines) {
  const row = Object.fromEntries(cols.map((k, i) => [k, line[i]]));
  const kiki = row.id === 'kiki-ribbon', rank = Number(row.rank);
  const base = kiki ? 'kiki_ribbon_' + row.rarity.toLowerCase() : row.id;
  const it = { uid: 'bqa-assist', base, from: 'quest', rarity: row.rarity, armorTier: rank };
  const key = [row.id, rank, row.rarity].join(' ');
  checked.add(key);
  const html = detail(it, true), weekly = detail(it, false), caption = q.bqgAssistCaption(it);
  const suffix = 't' + String(rank).padStart(2, '0');
  const art = kiki ? 'images/accessory/kiki-ribbon-' + (rank <= 4 ? 'NURL'[rank - 1] : suffix) + '.webp'
    : 'images/beat-quest-assistant-gear/' + base + '-' + suffix + '.webp';
  assert.equal(q.bqgArmorArt(base, rank), art, key);
  assert.ok(fs.existsSync(path.join(root, art)), art);
  images.add(art);
  for (const view of [html, weekly]) {
    assert.ok(view.includes('src="' + art + '"') && view.includes('mhqg-tile r' + row.rarity + '"'), key);
    assert.ok(view.includes('class="tr num">' + roman[rank] + '</i>') && view.includes(row.name), key);
  }
  assert.equal(caption.id, row.effect, key);
  assert.equal(caption.name, names[row.effect], key);
  assert.ok(caption.text.includes(row.rankEffect + '%'), key);
  assert.ok(html.includes(caption.name) && html.includes(caption.text) && html.includes('物語・修行で連戦を通して1回'), key);
  assert.ok(!html.includes('モチに付ける'), key);
  for (const [k, label] of [['resolvedHp', '最大ライフ'], ['resolvedAtk', '攻撃'], ['resolvedDef', '防御']]) {
    if (Number(row[k])) assert.ok(html.includes('<span>' + label + '</span><span class="num">—</span><span class="num">+' + row[k] + '</span>'), key + ' ' + k);
  }
  assert.equal(q.bqgCmp(it, null, true), 0, key);
  if (kiki) {
    const pct = 3 + 'NURL'.indexOf(it.rarity);
    assert.ok(weekly.includes('モチに付ける') && !weekly.includes(caption.name) && weekly.includes('攻撃 +' + pct + '%'), key);
    assert.ok(!html.includes('攻撃 +' + pct + '%'), key);
    assert.equal(q.bqgCmp(it, null), pct, key);
  } else {
    assert.ok(weekly.includes('物語・修行専用') && !weekly.includes('モチに付ける'), key);
  }
}
assert.equal(q.bqgAssistCaption({ base: 'kiki_ribbon_n', from: 'dungeon' }), null);
assert.equal(q.bqgAssistCaption({ base: 'wood_shield', armorTier: 2 }), null);
const worn = { a: { storyAcc1: 'r', storyAcc2: 'm' }, b: { charm: 'r' } };
const story = { record: { members: { a: { armor: null, acc: ['r', 'm', null] } } } };
assert.equal(q.bqgOwnerKey('r', worn, story), 'a');
assert.equal(q.bqgOwnerKey('r', worn, null), 'b');
assert.equal(q.bqgOwnerKey('m', worn, null), 'a');
assert.equal(lines.length, 200);
assert.equal(checked.size, 200);
assert.equal(images.size, 50);
assert.equal(early, 10);
console.log('装備詳細OK　物語・修行と週ボスで各200件、位別画像50枚、初出前の除外10件');
