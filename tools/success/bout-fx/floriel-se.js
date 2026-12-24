#!/usr/bin/env node
// フロリエルの技の音の組み立て。使うのは、もうゲームに入っている部品(audio/se-mb-p-*・x-* = CC0 の録音と自作の合成。表記の要らない物)だけ。
//   node tools/success/bout-fx/floriel-se.js   この表を monster-hero/data/monsuc-bout-se.json へ書く(ほかの技の行は変えない)
//   行 = [瞬間(振り付けの marks・hit・mid・last), 部品, ずらす ms, 大きさ dB, 高さ, くり返すごとの高さ]。G = 放つまで / L = 当たってから / db = 全体の大きさ
'use strict'; const fs = require('fs'), path = require('path'), F = path.resolve(__dirname, '../../../monster-hero/data/monsuc-bout-se.json');
const SE = {
  雪芽よ闇に灯れ: { db: -5.6, G: [['dusk', 'p-snow', 0, 0, 0.9], ['seed', 'p-seed', 0, 1, 1.1], ['seed', 'p-sparkle', 0, -4, 1.3], ['drop', 'p-tap', 0, 0, 1.4], ['rumble', 'p-hum-quake', 0, 1, 0.8]],
    L: [['hit', 'p-boom', 0, 0, 0.85], ['hit', 'p-burst', 0, 0, 0.9], ['hit', 'p-snow', 0, 0, 0.8], ['hit', 'p-sprout', 0, 1, 0.7], ['hit', 'p-leap-l', 40, 0, 0.95], ['wind', 'p-stretch', 0, 0, 0.8], ['slap', 'p-swing-xl', -40, 0, 1.2], ['slap', 'p-slap', 0, 1, 0.85], ['land', 'p-crater', 0, 1, 0.9], ['land', 'p-boom', 0, -1, 0.7], ['land', 'p-ice-break', 20, -4, 1.1], ['land', 'p-bloom', 60, -1, 1]] },
  目醒めよ氷棺の花: { db: -5.4, G: [['breath', 'p-frost-wind', 0, 0, 0.9], ['wrap', 'p-whirl', 0, -3, 1.1], ['lift', 'p-ice-in', 0, 0, 0.9], ['lift', 'p-soar', 40, -4, 1.1]],
    L: [['hit', 'p-lid', 0, 2, 0.7], ['hit', 'p-thud-l', 0, 0, 0.85], ['hit', 'p-ice-hit', 0, -2, 0.85], ['crack', 'p-crack', 0, -2, 1.1, 1.08], ['crack', 'p-ice-late', 0, -4, 1.1, 1.1], ['bloom', 'p-boom', 0, 1, 0.75], ['bloom', 'p-ice-break', 0, 2, 0.85], ['bloom', 'p-burst-l', 0, 1, 0.95], ['bloom', 'p-bloom-l', 30, 1, 1], ['bloom', 'p-petals', 220, 0, 1], ['land', 'p-crater', 0, 0, 0.95], ['land', 'p-thud-l', 0, -2, 0.85]] },
  幽幻なる氷華の大輪: { db: -3.8, G: [['pray', 'p-breath-in', 0, -2], ['pray', 'p-sparkle', 0, 1, 0.9], ['rise', 'p-soar', 0, 0, 0.95], ['column', 'p-pillar', 0, 1, 0.8], ['column', 'p-boom', 90, -2, 0.7], ['petal', 'p-bloom-s', 0, 0, 0.8, 1.1], ['ring', 'p-ring-metal', 0, 0, 0.9], ['hush', 'p-dark-in', 0, -4, 0.8], ['glint', 'p-glint', 0, 2, 1.1], ['dive', 'p-swing-xl', 0, 1, 0.8]],
    L: [['hit', 'p-ice-spike', 0, 1, 0.8], ['hit', 'p-hit-l', 0, -2, 0.85], ['mid#1-5', 'p-ice-spike', 0, 0, 0.85, 1.05], ['mid#1-5', 'p-hit-m', 0, -4, 0.9, 1.04], ['shutin', 'p-shrink', 0, 0, 0.8], ['pulse', 'p-hum-quake', 0, 3, 0.7, 1.12], ['pulse', 'p-thud-l', 0, -2, 0.7, 1.1], ['bloom', 'p-boom', 0, 2, 0.65], ['bloom', 'p-ice-break', 0, 1, 0.8], ['bloom', 'x-eik-mankai', 0, 2], ['storm', 'p-bell-low', 0, 0, 1], ['storm', 'p-gust-l', 60, -2, 0.9], ['land', 'p-crater', 0, -1, 0.9]] },
  風花よ宵を斬り裂け: { db: -2.5, G: [['dusk', 'p-frost-wind', 0, -4, 1.1], ['spin', 'p-whirl', 0, 0, 1, 1.12], ['spin', 'p-petals', 0, -4, 1.1], ['pass', 'p-dash-l', 0, 0, 1.1]],
    L: [['hit', 'p-cut-thin', 0, 1, 1], ['hit', 'p-swing-l', 0, -2, 1.2], ['split', 'p-cut-l', 0, 2, 0.8], ['split', 'p-cut-open', 0, 0, 0.9], ['split', 'p-boom', 0, -4, 0.8], ['split', 'p-petals', 80, -1, 1], ['back', 'p-leap', 0, -5, 1.1], ['last', 'p-thud', 390, -4, 1]] },
  霜華よ我が刃となれ: { db: -2.9, G: [['gather', 'p-gather', 0, 0, 1.1], ['form', 'p-ice-in', 0, 0, 1.1], ['draw', 'p-bow-draw', 0, 0, 0.9], ['shoot', 'p-bow-shot', 0, 1, 0.85]],
    L: [['hit', 'p-ice-spike', 0, 1, 0.9], ['hit', 'p-poke', 0, 0, 0.8], ['bloom', 'p-ice-break', 0, 1, 1.1], ['bloom', 'p-bloom-s', 0, 0, 0.8], ['bloom', 'p-hit-l', 0, -2, 0.9], ['land', 'p-thud', 0, -3]] },
  六花よ星を連れて降れ: { db: -4.2, G: [['point', 'p-swing-s', 0, -2, 1.1], ['star', 'p-glint', 0, 0, 1.2, 0.86], ['star', 'p-sparkle', 0, -5, 1.2, 0.9], ['fall#0', 'p-drop-in', 0, 0, 1.3]],
    L: [['hit', 'p-hit-m', 0, 0, 1.1], ['hit', 'p-ice-hit', 0, -2, 1.2], ['fall#1', 'p-drop-in', 0, 0, 1.1], ['mid#1', 'p-hit-l', 0, 0, 1], ['mid#1', 'p-ice-hit', 0, -2, 1], ['fall#2', 'p-swing-xl', 0, 0, 0.85], ['big', 'p-boom', 0, 2, 0.75], ['big', 'p-crater', 0, 0, 0.95], ['big', 'p-ice-break', 0, -1, 0.9], ['land', 'p-thud-l', 0, -4]] },
  雪蕾よ静寂を砕け: { db: -3.0, G: [['swell', 'p-stretch', 0, -2, 0.8], ['swell', 'p-snow', 60, 0, 0.9], ['toss', 'p-throw', 0, 1, 0.9]],
    L: [['hit', 'p-stomp', 0, 0, 0.8], ['hit', 'p-snow', 0, 0, 0.8], ['crack', 'p-crack', 0, 0, 1.2], ['burst', 'p-burst', 0, 1, 0.9], ['burst', 'p-ice-break', 0, 0, 1], ['burst', 'p-ripple', 0, 0, 0.7], ['burst', 'p-boom', 0, -2, 0.85], ['land', 'p-thud', 0, -2]] },
  花明かりよ地平を渡れ: { db: -3.3, G: [['touch', 'p-tap', 0, 0, 1], ['touch', 'p-light-on', 0, 0, 0.9], ['lamp', 'p-light-on', 0, -3, 0.95, 1.07], ['gather', 'p-gather', 0, 0, 1.2]],
    L: [['hit', 'p-bloom', 0, 1, 1.05], ['hit', 'p-hit-l', 0, -1, 0.9], ['mid#1', 'p-bloom', 0, 0, 0.92], ['mid#1', 'p-hit-l', 0, -1, 0.85], ['dawn', 'p-bloom-l', 0, 2, 0.95], ['dawn', 'p-boom', 0, 1, 0.75], ['dawn', 'p-wave', 0, 0, 0.9], ['land', 'p-crater', 0, -3, 1]] },
};
const t = JSON.parse(fs.readFileSync(F, 'utf8')); let n = 0;
for (const [name, x] of Object.entries(SE)) { for (const r of [...x.G, ...x.L]) if (!t.len[r[1]]) throw new Error(`部品が無い: ${name} ${r[1]}`); const old = t.tech[name], i = old ? old[0] : t.rows.length; t.rows[i] = [x.G, x.L]; t.tech[name] = [i, x.db, ...(x.crit == null ? [] : [x.crit, x.fin])]; n++; }
fs.writeFileSync(F, JSON.stringify(t)); console.log(n, '技の音を書いた');
