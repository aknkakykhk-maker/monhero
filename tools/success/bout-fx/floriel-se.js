#!/usr/bin/env node
// フロリエルの技の音の組み立て。使うのは、もうゲームに入っている部品(audio/se-mb-p-*・x-* = CC0 の録音と自作の合成。表記の要らない物)だけ。
//   node tools/success/bout-fx/floriel-se.js   この表を monster-hero/data/monsuc-bout-se.json へ書く(ほかの技の行は変えない)
//   行 = [瞬間(振り付けの marks・hit・mid・last), 部品, ずらす ms, 大きさ dB, 高さ, くり返すごとの高さ]。G = 放つまで / L = 当たってから / db = 全体の大きさ
'use strict'; const fs = require('fs'), path = require('path'), F = path.resolve(__dirname, '../../../monster-hero/data/monsuc-bout-se.json');
const SE = {
  雪芽よ闇に灯れ: { db: 0, G: [['dusk', 'p-snow', 0, 0, 0.9], ['seed', 'p-seed', 0, 1, 1.1], ['seed', 'p-sparkle', 0, -4, 1.3], ['drop', 'p-tap', 0, 0, 1.4], ['drop', 'p-sprout', 40, -1, 0.9]],
    L: [['hit', 'p-light-on', 0, 1, 1], ['hit', 'p-sprout', 0, 1, 0.75], ['hit', 'p-leap', 0, -2, 1.1], ['hit', 'p-bloom-s', 40, 0, 1], ['flip', 'p-leaf', 0, 1, 1.1], ['flip', 'p-boing', 0, -3, 1.1], ['land', 'p-thud', 0, -1, 1], ['land', 'p-snow', 0, -4, 1.1]] },
  目醒めよ氷棺の花: { db: -4.8, G: [['breath', 'p-frost-wind', 0, 0, 0.9], ['wrap', 'p-whirl', 0, -3, 1.1], ['lift', 'p-ice-in', 0, 0, 0.9], ['lift', 'p-soar', 40, -4, 1.1]],
    L: [['hit', 'p-lid', 0, 2, 0.75], ['hit', 'p-thud-l', 0, -1, 0.95], ['hit', 'p-ice-hit', 0, -1, 0.85], ['pulse', 'p-hum-quake', 0, -3, 1.3, 1.12], ['pulse', 'p-sparkle', 0, -7, 0.9, 1.12], ['bloom', 'p-ice-break', 0, 1, 0.95], ['bloom', 'p-bloom-l', 0, 2, 1], ['bloom', 'p-burst', 0, -2, 0.95], ['bloom', 'p-petals', 160, 0, 1], ['land', 'p-thud-l', 0, -4, 1.05]] },
  幽幻なる氷華の大輪: { db: -0.8, G: [['pray', 'p-breath-in', 0, -2], ['pray', 'p-sparkle', 0, 1, 0.9], ['rise', 'p-soar', 0, 0, 0.95], ['rise', 'p-petals', 0, -1, 1], ['petal', 'p-bloom-s', 0, -2, 0.8, 1.08], ['petal', 'p-ice-late', 0, -7, 1, 1.05], ['ring', 'p-ring-metal', 0, 0, 0.9], ['flake', 'p-glint', 0, 1, 1.25], ['stand', 'p-swing-xl', 0, -1, 0.9]],
    L: [['hit', 'p-ice-spike', 0, 1, 0.8], ['hit', 'p-hit-l', 0, -2, 0.95], ['mid#1-3', 'p-ice-spike', 0, -1, 0.9, 1.06], ['mid#1-3', 'p-hit-m', 0, -5, 1, 1.05], ['close', 'p-shrink', 0, 0, 0.8], ['close', 'p-gather-l', 0, -2, 1.1], ['bloom', 'x-eik-mankai', 0, 1], ['bloom', 'p-ice-break', 0, 0, 0.85], ['wide', 'p-bell-low', 0, -1, 1], ['wide', 'p-petals', 60, -1, 0.9], ['land', 'p-thud', 0, -4]] },
};
const t = JSON.parse(fs.readFileSync(F, 'utf8')); let n = 0;
for (const [name, x] of Object.entries(SE)) { for (const r of [...x.G, ...x.L]) if (!t.len[r[1]]) throw new Error(`部品が無い: ${name} ${r[1]}`); const old = t.tech[name], i = old ? old[0] : t.rows.length; t.rows[i] = [x.G, x.L]; t.tech[name] = [i, x.db, ...(x.crit == null ? [] : [x.crit, x.fin])]; n++; }
fs.writeFileSync(F, JSON.stringify(t)); console.log(n, '技の音を書いた');
