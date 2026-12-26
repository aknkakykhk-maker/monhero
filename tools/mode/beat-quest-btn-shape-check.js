#!/usr/bin/env node
// ビートクエスト: 横に並ぶ金と緑のボタンの、角・余白・下の段の厚みが同じかを確かめる(画面なし)。緑(薄い板)の値を変えたら、金の値も一緒に変える。
//   node tools/mode/beat-quest-btn-shape-check.js
'use strict';
const assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const part = (f) => fs.readFileSync(path.join(__dirname, '../../monster-hero/src/parts', f), 'utf8').split('\n');
const skin = part('42-refresh-skin.jsx').find((l) => /:is\(\.mhg-plate\.thin,/.test(l) && /border-radius/.test(l));
const stone = part('42-refresh-stone.jsx'), thin = stone.find((l) => /:is\(\.mhg-plate\.thin,.*box-shadow:0 0 0/.test(l)), gold = stone.find((l) => l.includes('${RF_BQ} .mhg-plate:not(.thin)') && !l.includes(':active'));
assert(skin && thin && gold, 'ボタンの決まりが見つからない');
const get = (l, k) => { const m = new RegExp(`[{;]${k}:([^;}]+)`).exec(l); assert(m, `${k} が無い: ${l.slice(0, 80)}`); return m[1]; };
for (const k of ['border-radius', 'margin']) assert.equal(get(gold, k), get(skin, k), `金と緑の ${k} が違う`);
assert.equal(get(gold, 'border-width'), get(thin, 'border').split(' ')[0], '金と緑のふちの太さが違う');
const step = (l) => /0 (\d+)px 0 1\.5px #[0-9a-f]+\}?$/.exec(get(l, 'box-shadow'))[1];
assert.equal(step(gold), step(thin), '金と緑の下の段の厚みが違う');
console.log('OK: 金と緑のボタンの形がそろっている');
