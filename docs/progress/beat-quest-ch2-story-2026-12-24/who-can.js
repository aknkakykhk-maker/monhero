// お話で渡す7本を、相棒+決まった仲間2体の隊のだれかが使えるか。 node who-can.js <使える武器の表(FIT.md の形)>
//   表は今は案(枝 claude/beat-quest-weapon-hold-20261224 の FIT.md)。確定(21 の equip-can.js)が出たら数え直す
'use strict';
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '../../..');
const NAME = { Mocchi: 'モッチー', Tiger: 'ライガー', Suezo: 'スエゾー', Golem: 'ゴーレム', Ham: 'ハム', Pixie: 'ピクシー', Mia: 'ミーア', Pandora: 'パンドラ', Monol: 'モノリス', Oboro: 'オボロゲソウ', Plant: 'プラント', Zan: 'ザン', Eiki: 'エイキ', Mitarashi: 'ミタラシ', KenshiMocchi: '剣士モッチー', Ark: 'アーク', Floriel: 'フロリエル', Iblis: 'イブリース', Snegurochka: 'スネグーラチカ', Undine: 'ウンディーネ', Yaobikuni: 'ヤオビクニ', Yggdrasil: 'ユグドラシル', MelWhip: 'メルホイップ', Melody: 'メロディー', Kuromy: 'クロミー', Illumine: 'イルミネ', Dreamy: 'ドリーミィ', Kyubi: 'キュービ', Orihime: 'オリヒメ', Ghost: 'ゴースト', Spooky: 'スプーキー' };
const can = Object.fromEntries([...fs.readFileSync(process.argv[2], 'utf8').matchAll(/^\| ([^|]+) \| ([^|]+) \|/gm)].map((m) => [m[1].trim(), m[2].trim().split('・')]));
const el = Object.fromEntries([...fs.readFileSync(path.join(root, 'monster-hero/src/parts/39-beat-quest.jsx'), 'utf8').matchAll(/^  (\w+): Object\.freeze\(\{ id: '\w+', el: '(\w+)'/gm)].map((m) => [m[1], m[2]]));
const picks = Object.keys(NAME).filter((k) => el[k] && can[NAME[k]]), team = (p) => [p, ...['Tiger', 'Suezo', 'Mocchi'].filter((m) => m !== p && el[m] !== el[p]).slice(0, 2)];
console.log('相棒', picks.length, '体 / 表に無い:', Object.keys(NAME).filter((k) => !picks.includes(k)).map((k) => NAME[k]).join('・') || 'なし');
for (const [no, w, alt] of [[11, '短剣', '投げ輪'], [12, '投げ輪', '鈴'], [13, '爪', '手甲'], [14, '魔導書', '鈴'], [15, 'ばち', '投げ輪'], [16, '弓', '槍'], [18, '杖', '槍']]) {
  const use = (p, x) => team(p).some((m) => can[NAME[m]].includes(x)), ng = picks.filter((p) => !use(p, w));
  console.log(`第${no}話 ${w}: 使えない隊 ${ng.length}/${picks.length} ${ng.map((p) => NAME[p]).join('・')} → 代わりの${alt}なら残り ${ng.filter((p) => !use(p, alt)).length}`);
}
