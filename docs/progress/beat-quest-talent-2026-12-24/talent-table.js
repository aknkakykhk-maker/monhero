// talents.js・uniques.js と sim/ の測った数字から、TALENTS.md と UNIQUES.md の表の部分を作る: node talent-table.js talents|uniques
'use strict';
const fs = require('fs'), path = require('path'), T = require('./talents.js'), U = require('./uniques.js');
const JA = 'Mocchi モッチー,KenshiMocchi 剣士モッチー,Mitarashi ミタラシ,Tiger ライガー,Ham ハム,Suezo スエゾー,Golem ゴーレム,Pixie ピクシー,Mia ミーア,Pandora パンドラ,Monol モノリス,Zan ザン,Eiki エイキ,Ark アーク,Iblis イブリース,Floriel フロリエル,Snegurochka スネグーラチカ,Undine ウンディーネ,Yaobikuni ヤオビクニ,Yggdrasil ユグドラシル,MelWhip メルホイップ,Melody メロディー,Kuromy クロミー,Oboro オボロゲソウ,Plant プラント,Ghost ゴースト,Spooky スプーキー,Illumine イルミネ,Dreamy ドリーミィ,Kyubi キュービ,Orihime オリヒメ'.split(',').map((x) => x.split(' ')), ja = Object.fromEntries(JA);
const load = (...fs0) => Object.assign({}, ...fs0.map((f) => Object.fromEntries(fs.readFileSync(path.join(__dirname, 'sim', f + '.txt'), 'utf8').trim().split('\n').filter((l) => l[0] === '|').map((l) => { const c = l.split('|').map((x) => x.trim()); return [c[1], { n: Math.max(0, parseFloat(c[2])).toFixed(1), left: (([a, b]) => b - a)(c[5].match(/\d+/g).map(Number)) }]; }))));
const fmt = (r) => (r ? `${r.n}番・残り${r.left >= 0 ? '+' : ''}${r.left}` : '—'), one = (r) => (r ? `${r.n}番・残り${r.left >= 0 ? '+' : ''}${r.left}` : '—');
const byId = Object.fromEntries(T.COMMON.map((x) => [x.id, x])), out = [];
if (process.argv[2] === 'uniques') {
  const a = load('uniq80', 'uq3_80', 'uq1_80'), b = load('uniq60', 'uq3_60');
  out.push('| 話 | 名前 | 元 | 一押し | 生まれる戦い方 | 80%の人 | 60%の人 |', '|---|---|---|---|---|---|---|'); const F = { spear: '槍', bell: '鈴', axe: '斧', fan: '扇', gauntlet: '手甲', tome: '魔導書', stick: 'ばち', greatsword: '大剣', baton: '指揮棒', hammer: '大槌' };
  U.forEach((x) => out.push(`| ${x.ep} ${x.boss} | **${x.name}** | ${F[x.form]} | ${x.say} | ${x.play} | ${one(a[x.name])} | ${one(b[x.name])} |`));
} else {
  const a = load('common80'), b = load('common60'), c = load('own80'), d = load('own60'), seen = {};
  out.push('### 節目の並び', '| Lv | 1つ目 | 2つ目 | 3つ目 |', '|---|---|---|---|');
  T.STEPS.forEach(([lv, l]) => out.push(`| ${lv} | ${l.map((id) => { seen[id] = (seen[id] || 0) + 1; return (id === 'own' ? '**その子だけの能力**' : byId[id].name) + (seen[id] > 1 ? ' Ⅱ' : ''); }).join(' | ')} |`));
  out.push('', '### 共通の16種', '| 向き | 名前 | ひとこと | 80%の人 | 60%の人 |', '|---|---|---|---|---|'); T.COMMON.forEach((x) => out.push(`| ${x.way} | **${x.name}** | ${x.say} | ${fmt(a[x.name])} | ${fmt(b[x.name])} |`));
  out.push('', '### その子だけの31種', '| 子 | 名前 | ひとこと | つながり | 80%の人 | 60%の人 |', '|---|---|---|---|---|---|'); T.OWN.forEach((x) => out.push(`| ${ja[x.sp]} | **${x.name}** | ${x.say} | ${x.why} | ${fmt(c[x.name])} | ${fmt(d[x.name])} |`));
}
console.log(out.join('\n'));
